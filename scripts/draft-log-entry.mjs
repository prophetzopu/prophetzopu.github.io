/**
 * Drafts, refreshes, and backfills Slop Garden log entries using the free-tier
 * Google Gemini API (gemini-3.5-flash-lite) behind a clean ordered-provider
 * seam so secondary fallbacks (e.g., OpenRouter) can be wired in later.
 *
 * Zero extra npm dependencies. Follows the frontmatter schema and voice rules
 * from .claude/skills/log-entry/.
 *
 * Critical Gemini 429 rule:
 *   Even when a daily RPD quota is exhausted, Gemini can return a misleading
 *   RetryInfo.retryDelay (e.g. "34s"). Always inspect error.details for
 *   QuotaFailure.violations[].quotaId (and quotaMetric) before retrying:
 *     - PerDay / Daily -> DailyQuotaExhaustedError immediately (0 retries).
 *     - PerMinute / RPM / TPM or 5xx -> bounded exponential backoff + jitter
 *       respecting RetryInfo.retryDelay, capped tightly so CI runners never block.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_GEMINI_MODEL = 'gemma-4-26b-a4b-it';
export const DEFAULT_MODEL_CHAIN = Object.freeze([
  'gemma-4-26b-a4b-it',
  'gemma-4-31b-it',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
]);
export const GEMMA_MAX_INPUT_TOKENS = 12000;
export const DEFAULT_MAX_RETRIES = 3;
export const DEFAULT_RETRY_BUDGET_MS = 45000;
export const DEFAULT_BASE_DELAY_MS = 2000;
export const DEFAULT_MAX_DELAY_MS = 20000;
export const DEFAULT_REQUEST_TIMEOUT_MS = 30000;
export const DEFAULT_BACKFILL_INTERVAL_MS = 4500;
export const TRANSIENT_STATUSES = new Set([500, 502, 503, 504]);

const DAILY_ID_RE = /(?:per\s*day|daily)/i;
const PER_MINUTE_ID_RE = /(?:per\s*minute|\brpm\b|\btpm\b)/i;
const DAILY_MESSAGE_RE =
  /(?:per[\s_-]*day|daily\s+quota|requests\s+per\s+day|\brpd\b|quota\s+exceeded.*?\bday\b|exceeded\s+your\s+current\s+quota.*?\bday\b|perday)/is;
const DURATION_PART_RE = /(\d+(?:\.\d+)?)(ms|s|m|h)/gi;

export class DailyQuotaExhaustedError extends Error {
  constructor(message, { quotaId = null, quotaMetric = null, retryDelayMs = null } = {}) {
    super(message);
    this.name = 'DailyQuotaExhaustedError';
    this.quotaId = quotaId;
    this.quotaMetric = quotaMetric;
    this.retryDelayMs = retryDelayMs;
  }
}

export class TransientProviderError extends Error {
  constructor(message, { status = null, retryDelayMs = null } = {}) {
    super(message);
    this.name = 'TransientProviderError';
    this.status = status;
    this.retryDelayMs = retryDelayMs;
  }
}

function getGeminiModelChain(explicitModel) {
  if (explicitModel && String(explicitModel).trim()) {
    return [String(explicitModel).trim()];
  }
  const envChain = String(process.env.GEMINI_MODEL_CHAIN || '').trim();
  if (envChain) {
    const parsed = envChain.split(',').map((m) => m.trim()).filter(Boolean);
    if (parsed.length > 0) return parsed;
  }
  const envModel = String(process.env.GEMINI_MODEL || '').trim();
  if (envModel) {
    return [envModel, ...DEFAULT_MODEL_CHAIN.filter((m) => m !== envModel)];
  }
  return [...DEFAULT_MODEL_CHAIN];
}

export function estimateInputTokens(systemPrompt, userPrompt) {
  const totalChars = String(systemPrompt || '').length + String(userPrompt || '').length;
  return Math.max(1, Math.floor(totalChars / 4));
}

function isModelNotFoundError(status, message) {
  return (status === 404 || status === 400) && /(?:not\s+found|not\s+supported|unknown\s+model|invalid\s+model)/i.test(String(message || ''));
}

function getRetryBudgetMs() {
  const parsed = Number(process.env.GEMINI_RETRY_BUDGET_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_RETRY_BUDGET_MS;
}

function stripMarkdownFences(text) {
  return String(text || '')
    .replace(/<(?:thought|think)>[\s\S]*?<\/(?:thought|think)>/gi, '')
    .trim()
    .replace(/^```(?:markdown|md)?\r?\n/i, '')
    .replace(/\r?\n```$/, '')
    .trim();
}

export function redactSecrets(text, apiKey = process.env.GEMINI_API_KEY) {
  let out = String(text || '');
  if (apiKey) {
    out = out.split(apiKey).join('[REDACTED]');
  }
  out = out.replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
  out = out.replace(/(authorization:\s*bearer\s+)\S+/gi, '$1[REDACTED]');
  out = out.replace(/(x-goog-api-key:\s*)\S+/gi, '$1[REDACTED]');
  return out;
}

function formatSafeError(err, apiKey) {
  if (!err) return 'unknown error';
  return redactSecrets(`${err.name || 'Error'}: ${err.message || String(err)}`, apiKey);
}

export function parseRetryDelayMs(value) {
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return value * 1000;
  }
  const text = String(value).trim();
  if (!text) return null;
  const numeric = Number(text);
  if (Number.isFinite(numeric) && numeric >= 0 && /^\d+(?:\.\d+)?$/.test(text)) {
    return numeric * 1000;
  }
  DURATION_PART_RE.lastIndex = 0;
  let totalMs = 0;
  let consumed = '';
  let match;
  while ((match = DURATION_PART_RE.exec(text)) !== null) {
    consumed += match[0];
    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    if (unit === 'ms') totalMs += amount;
    else if (unit === 's') totalMs += amount * 1000;
    else if (unit === 'm') totalMs += amount * 60000;
    else if (unit === 'h') totalMs += amount * 3600000;
  }
  if (!consumed || consumed.replace(/\s+/g, '').toLowerCase() !== text.replace(/\s+/g, '').toLowerCase()) {
    return null;
  }
  return Math.max(0, totalMs);
}

function parseRetryAfterMs(headers) {
  if (!headers) return null;
  const raw = typeof headers.get === 'function' ? headers.get('retry-after') : headers['retry-after'] ?? headers['Retry-After'];
  if (!raw) return null;
  const text = String(raw).trim();
  if (/^\d+(?:\.\d+)?$/.test(text)) {
    return Math.max(0, Number(text) * 1000);
  }
  const dateMs = Date.parse(text);
  if (Number.isFinite(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }
  return null;
}

function extractErrorObject(bodyText) {
  if (!bodyText || !String(bodyText).trim()) return null;
  try {
    const parsed = JSON.parse(bodyText);
    if (Array.isArray(parsed) && parsed[0]?.error && typeof parsed[0].error === 'object') {
      return parsed[0].error;
    }
    if (parsed && typeof parsed === 'object') {
      if (parsed.error && typeof parsed.error === 'object') return parsed.error;
      if ('details' in parsed || 'message' in parsed) return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Classifies a Gemini HTTP error response into daily_quota, rate_limit,
 * transient, or fatal. Always inspects QuotaFailure before trusting RetryInfo.
 */
export function classifyGeminiError(status, bodyText, headers = null) {
  const errObj = extractErrorObject(bodyText);
  const message =
    typeof errObj?.message === 'string'
      ? errObj.message.trim()
      : String(bodyText || '').replace(/\s+/g, ' ').trim().slice(0, 300);

  let retryDelayMs = null;
  let quotaId = null;
  let quotaMetric = null;
  let sawDaily = false;
  let sawPerMinute = false;

  const details = Array.isArray(errObj?.details) ? errObj.details : [];
  for (const detail of details) {
    if (!detail || typeof detail !== 'object') continue;
    const type = String(detail['@type'] || '').toLowerCase();
    if (type.includes('retryinfo') || 'retryDelay' in detail) {
      const parsedDelay = parseRetryDelayMs(detail.retryDelay);
      if (parsedDelay !== null && retryDelayMs === null) {
        retryDelayMs = parsedDelay;
      }
    }
    if (type.includes('quotafailure') || Array.isArray(detail.violations)) {
      for (const v of detail.violations || []) {
        if (!v || typeof v !== 'object') continue;
        const vId = String(v.quotaId || '').trim();
        const vMetric = String(v.quotaMetric || '').trim();
        if (vId && !quotaId) quotaId = vId;
        if (vMetric && !quotaMetric) quotaMetric = vMetric;
        const combined = `${vId} ${vMetric}`;
        if (DAILY_ID_RE.test(combined)) {
          sawDaily = true;
          quotaId = vId || quotaId;
          quotaMetric = vMetric || quotaMetric;
        } else if (PER_MINUTE_ID_RE.test(combined)) {
          sawPerMinute = true;
        }
      }
    }
  }

  if (retryDelayMs === null) {
    retryDelayMs = parseRetryAfterMs(headers);
  }

  if (status === 429) {
    if (sawDaily) {
      return { kind: 'daily_quota', quotaId, quotaMetric, retryDelayMs, message: message || 'Daily quota exhausted' };
    }
    if (!sawPerMinute && DAILY_MESSAGE_RE.test(message)) {
      return { kind: 'daily_quota', quotaId, quotaMetric, retryDelayMs, message: message || 'Daily quota exhausted' };
    }
    return { kind: 'rate_limit', quotaId, quotaMetric, retryDelayMs, message: message || 'Rate limit exceeded' };
  }

  if (TRANSIENT_STATUSES.has(status)) {
    return { kind: 'transient', quotaId, quotaMetric, retryDelayMs, message: message || `HTTP ${status}` };
  }

  return { kind: 'fatal', quotaId, quotaMetric, retryDelayMs, message: message || `HTTP ${status}` };
}

export function computeBackoffMs(
  attemptIndex,
  {
    baseDelayMs = DEFAULT_BASE_DELAY_MS,
    maxDelayMs = DEFAULT_MAX_DELAY_MS,
    retryDelayFloorMs = null,
    jitterRatio = 0.25,
    rng = Math.random,
  } = {}
) {
  const exp = Math.min(maxDelayMs, Math.max(0, baseDelayMs) * 2 ** Math.max(0, attemptIndex));
  const jitter = exp * Math.max(0, jitterRatio) * Math.max(0, Math.min(1, rng()));
  let delay = exp + jitter;
  if (retryDelayFloorMs !== null && retryDelayFloorMs > delay) {
    delay = retryDelayFloorMs;
  }
  return Math.max(0, Math.round(delay));
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates a Gemini Free-Tier provider matching the shared ordered-provider seam.
 */
export function createGeminiProvider({
  apiKey = process.env.GEMINI_API_KEY,
  model = null,
  models = null,
  maxRetries = DEFAULT_MAX_RETRIES,
  retryBudgetMs = getRetryBudgetMs(),
  baseDelayMs = DEFAULT_BASE_DELAY_MS,
  maxDelayMs = DEFAULT_MAX_DELAY_MS,
  requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  gemmaMaxInputTokens = GEMMA_MAX_INPUT_TOKENS,
  fetchImpl = globalThis.fetch,
  sleep = defaultSleep,
  now = () => Date.now(),
  rng = Math.random,
} = {}) {
  const baseChain = Array.isArray(models) && models.length > 0
    ? models.map((m) => String(m).trim()).filter(Boolean)
    : getGeminiModelChain(model);
  return {
    name: 'gemini',
    model: baseChain[0] || DEFAULT_GEMINI_MODEL,
    models: baseChain,
    isConfigured() {
      return Boolean(apiKey && String(apiKey).trim());
    },
    async generate(systemPrompt, userPrompt) {
      if (!this.isConfigured()) {
        throw new Error('GEMINI_API_KEY not set');
      }
      const startMs = now();
      const estInputTokens = estimateInputTokens(systemPrompt, userPrompt);
      const bypassGemma = estInputTokens > gemmaMaxInputTokens;
      const eligibleModels = bypassGemma
        ? baseChain.filter((m) => !m.startsWith('gemma-'))
        : [...baseChain];
      const candidates = eligibleModels.length > 0 ? eligibleModels : [...baseChain];

      let lastError = null;
      let lastDailyError = null;
      let fallbackHops = 0;
      let quotaReason = bypassGemma ? 'gemma_token_gate' : null;
      let dailyCount = 0;
      let skippedCount = 0;

      for (const activeModel of candidates) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(activeModel)}:generateContent`;
        let cascadedToNext = false;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          let res;
          try {
            res = await fetchImpl(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': String(apiKey).trim(),
              },
              signal: AbortSignal.timeout(requestTimeoutMs),
              body: JSON.stringify({
                ...(systemPrompt
                  ? { systemInstruction: { parts: [{ text: systemPrompt }] } }
                  : {}),
                contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
              }),
            });
          } catch (err) {
            const safeMsg = formatSafeError(err, apiKey);
            lastError = new TransientProviderError(`Gemini network error (${activeModel}): ${safeMsg}`);
            const delayMs = computeBackoffMs(attempt, { baseDelayMs, maxDelayMs, rng });
            const elapsedMs = now() - startMs;
            if (candidates.length === 1 && attempt < maxRetries && elapsedMs + delayMs <= retryBudgetMs) {
              await sleep(delayMs);
              continue;
            }
            quotaReason = 'network_error';
            fallbackHops += 1;
            cascadedToNext = true;
            break;
          }

          if (res.ok) {
            const data = await res.json();
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
            if (!text) {
              throw new Error(`Gemini API (${activeModel}) returned empty completion text`);
            }
            console.log(
              JSON.stringify({
                event: 'gemini_router_call',
                script: 'draft-log-entry',
                model_selected: activeModel,
                est_input_tokens: estInputTokens,
                fallback_hops: fallbackHops,
                quota_reason: quotaReason,
                latency_ms: Math.max(0, Math.round(now() - startMs)),
              })
            );
            return stripMarkdownFences(text);
          }

          const errBody = await res.text().catch(() => '');
          const classified = classifyGeminiError(res.status, errBody, res.headers);
          const safeMsg = redactSecrets(classified.message, apiKey);

          if (classified.kind === 'daily_quota') {
            dailyCount += 1;
            quotaReason = `per_day:${classified.quotaId || 'PerDay'}`;
            lastDailyError = new DailyQuotaExhaustedError(
              `Gemini daily quota exhausted on ${activeModel} (${classified.quotaId || 'PerDay'}): ${safeMsg}`,
              {
                quotaId: classified.quotaId,
                quotaMetric: classified.quotaMetric,
                retryDelayMs: classified.retryDelayMs,
              }
            );
            lastError = lastDailyError;
            fallbackHops += 1;
            cascadedToNext = true;
            break; // 0 retries on this model; cascade immediately to next model in chain.
          }

          if (isModelNotFoundError(res.status, classified.message)) {
            skippedCount += 1;
            quotaReason = `model_unsupported:${res.status}`;
            lastError = new Error(`Gemini model ${activeModel} unsupported (HTTP ${res.status}): ${safeMsg}`);
            fallbackHops += 1;
            cascadedToNext = true;
            break;
          }

          if (classified.kind === 'rate_limit' || classified.kind === 'transient') {
            lastError = new TransientProviderError(
              `Gemini HTTP ${res.status} on ${activeModel} (${classified.kind}): ${safeMsg}`,
              { status: res.status, retryDelayMs: classified.retryDelayMs }
            );
            const hasMoreModels = candidates.indexOf(activeModel) < candidates.length - 1;
            if (hasMoreModels) {
              quotaReason = `http_${res.status}:${classified.kind}`;
              fallbackHops += 1;
              cascadedToNext = true;
              break;
            }
            const delayMs = computeBackoffMs(attempt, {
              baseDelayMs,
              maxDelayMs,
              retryDelayFloorMs: classified.retryDelayMs,
              rng,
            });
            const elapsedMs = now() - startMs;
            if (attempt < maxRetries && elapsedMs + delayMs <= retryBudgetMs) {
              console.warn(
                `[draft-log-entry] HTTP ${res.status} on ${activeModel} (${classified.kind}); retrying in ${Math.round(delayMs)}ms (attempt ${attempt + 1}/${maxRetries})`
              );
              await sleep(delayMs);
              continue;
            }
            throw lastError;
          }

          throw new Error(`Gemini API request failed on ${activeModel} (HTTP ${res.status}): ${safeMsg}`);
        }

        if (!cascadedToNext) break;
      }

      if (lastDailyError && dailyCount + skippedCount >= candidates.length) {
        throw lastDailyError;
      }
      throw lastError || new Error('Gemini API request failed without a response');
    },
  };
}

/**
 * Runs an ordered list of providers (only Gemini is active today; OpenRouter
 * can be appended later without rewriting callers).
 */
export async function runProviderChain(providers, systemPrompt, userPrompt) {
  let lastError = null;
  for (const provider of providers) {
    if (!provider || !provider.isConfigured()) {
      lastError = new Error(`Provider '${provider?.name || 'unknown'}' is not configured`);
      continue;
    }
    try {
      return await provider.generate(systemPrompt, userPrompt);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('No configured LLM providers available');
}

export async function callGeminiFlashLite(systemPromptOrPrompt, maybeUserPrompt, options = {}) {
  const systemPrompt = maybeUserPrompt === undefined ? '' : systemPromptOrPrompt;
  const userPrompt = maybeUserPrompt === undefined ? systemPromptOrPrompt : maybeUserPrompt;
  const provider = createGeminiProvider(options);
  return provider.generate(systemPrompt, userPrompt);
}

function yamlQuote(value) {
  return JSON.stringify(String(value ?? ''));
}

export function buildPlaceholderLogEntry({
  manifest,
  originalDate,
  today = new Date().toISOString().slice(0, 10),
  isUpdate = false,
}) {
  const title = manifest.title || manifest.slug;
  const commits = (manifest.commits || []).slice(0, 15).map((c) => String(c));
  const readmeExcerpt = String(manifest.readme_excerpt || '').slice(0, 3000);
  const frontmatter = [
    '---',
    `title: ${title} — Build & Deploy`,
    `date: ${originalDate}`,
    ...(isUpdate ? [`updated: ${today}`] : []),
    `summary: Built and deployed ${title} (${manifest.tag}).`,
    'type: game',
    'tags:',
    '  - project',
    '  - web',
    'aiDraftPending: true',
    'pendingDraftMeta:',
    `  slug: ${yamlQuote(manifest.slug)}`,
    `  title: ${yamlQuote(title)}`,
    `  tag: ${yamlQuote(manifest.tag || 'site-latest')}`,
    ...(manifest.repo ? [`  repo: ${yamlQuote(manifest.repo)}`] : []),
    `  isUpdate: ${isUpdate ? 'true' : 'false'}`,
    `  originalDate: ${yamlQuote(originalDate)}`,
    ...(commits.length > 0
      ? ['  commits:', ...commits.map((c) => `    - ${yamlQuote(c)}`)]
      : []),
    ...(readmeExcerpt ? [`  readmeExcerpt: ${yamlQuote(readmeExcerpt)}`] : []),
    '---',
  ].join('\n');

  const bulletCommits = commits.slice(0, 8).map((c) => `- ${c}`).join('\n');
  const body = `\nDeployed **${title}** (\`${manifest.tag}\`).\n\n${bulletCommits ? `## Recent Changes\n\n${bulletCommits}\n\n` : ''}[Play ${title} →](/${manifest.slug})\n`;
  return `${frontmatter}\n${body}`;
}

export function buildLogPrompts({ manifest, originalDate, today, isUpdate }) {
  const title = manifest.title || manifest.slug;
  const systemPrompt =
    'You are writing a blog post for "Slop Garden" (an Astro static site). Output ONLY the complete Markdown file including YAML frontmatter (no surrounding code fences).';

  const userPrompt = `Strict rules (from .claude/skills/log-entry/SKILL.md):
1. YAML frontmatter fields:
   - title: Human-readable title (avoid repeating "— Build & Deploy" on every post)
   - date: ${originalDate} (unquoted YYYY-MM-DD)
   ${isUpdate ? `- updated: ${today} (unquoted YYYY-MM-DD)` : ''}
   - summary: One concrete sentence (no quotes needed unless it contains a colon)
   - type: REQUIRED strict classification — pick exactly one of:
       * game      (playable games and game prototypes)
       * tool      (interactive non-game web apps, calculators, dashboards, utilities)
       * reference (research apps, pattern guides, glossaries, knowledge indexes)
       * post      (standalone essays, tutorials, or notes with no live app)
     Do NOT classify tools or reference apps as game.
   - topic: Optional short topic label ONLY when type is reference (e.g. "Architecture & Patterns", "AI & Infrastructure", "Web & Privacy", "Knowledge & Trivia").
   - tags: YAML list of 2-4 short, lowercase kebab-case tags (reuse from: ai, game, game-dev, threejs, phaser, typescript, canvas, prototype, story, stealth, action, rpg, react, tool, reference, meta, site, workflow, tutorial). Do NOT add the tag "game" unless type is game.
2. Voice: First person ("I built..."), direct, specific, honest. No marketing hype or filler.
3. Choose the BEST matching post format (do NOT repeat the exact same template every time):
   - **Build Log** (full project walkthrough): What it is, core loop/features, notable technical choices, and what is rough/next. Use for major launches.
   - **Field Note / Quick Ship** (brief 2-3 paragraphs + screenshot/link): Short update focused on what changed or shipped and why it matters. Use for small ships and updates.
   - **Architecture / Deep Dive**: Focus on one interesting technical problem, trade-off, or system design choice from readme_excerpt/commits and how it was solved.
4. Formatting:
   - Focus on the game/app itself; ignore CI/CD, GitHub Actions, or release-workflow setup commits.
   - Use ## headings (never #) when sections are warranted.
   - End with a root-absolute launch link: [Play ${title} →](/${manifest.slug}) (or "Open" / "Launch" for tools and reference apps).

Project release metadata:
${JSON.stringify(
  {
    slug: manifest.slug,
    title,
    tag: manifest.tag,
    commits: (manifest.commits || []).slice(0, 15),
    readme_excerpt: (manifest.readme_excerpt || '').slice(0, 3000),
  },
  null,
  2
)}`;
  return { systemPrompt, userPrompt };
}

function archiveExistingEntry(logDir, logPath, logSlug) {
  const existing = fs.readFileSync(logPath, 'utf8');
  const updatedMatch = existing.match(/^updated:\s*(\d{4}-\d{2}-\d{2})/m);
  const dateMatch = existing.match(/^date:\s*(\d{4}-\d{2}-\d{2})/m);
  const archiveDate = (updatedMatch && updatedMatch[1]) || (dateMatch && dateMatch[1]) || new Date().toISOString().slice(0, 10);

  const archiveDir = path.join(logDir, archiveDate);
  if (fs.existsSync(archiveDir)) {
    return dateMatch ? dateMatch[1] : archiveDate;
  }

  let archived = existing
    .replace(/^updated:.*\n?/m, '')
    .replace(/^date:\s*.+$/m, `date: ${archiveDate}`);

  if (!/^versionOf:/m.test(archived)) {
    archived = archived.replace(/\n---\n/, `\nversionOf: ${logSlug}\n---\n`);
  }

  fs.mkdirSync(archiveDir, { recursive: true });
  fs.writeFileSync(path.join(archiveDir, 'index.md'), archived, 'utf8');
  return dateMatch ? dateMatch[1] : archiveDate;
}

export async function draftLogEntry({ manifest, logDir, logPath, isUpdate, providers = null }) {
  const today = new Date().toISOString().slice(0, 10);
  const logSlug = manifest.log_slug || manifest.slug;

  let originalDate = today;
  if (isUpdate && fs.existsSync(logPath)) {
    originalDate = archiveExistingEntry(logDir, logPath, logSlug);
  }

  const { systemPrompt, userPrompt } = buildLogPrompts({ manifest, originalDate, today, isUpdate });
  const activeProviders = providers || [createGeminiProvider()];

  let markdown = '';
  let usedPlaceholder = false;
  try {
    markdown = await runProviderChain(activeProviders, systemPrompt, userPrompt);
    if (!markdown.startsWith('---')) {
      throw new Error('LLM response did not start with YAML frontmatter.');
    }
  } catch (err) {
    usedPlaceholder = true;
    const reason = formatSafeError(err);
    console.warn(
      `[draft-log-entry] LLM unavailable (${reason}); writing deterministic placeholder with aiDraftPending: true.`
    );
    markdown = buildPlaceholderLogEntry({ manifest, originalDate, today, isUpdate });
  }

  fs.mkdirSync(logDir, { recursive: true });
  fs.writeFileSync(logPath, `${markdown.trimEnd()}\n`, 'utf8');
  return { usedPlaceholder };
}

// --- Backfill helpers for post-reset regeneration ---

function splitFrontmatter(content) {
  const match = String(content).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return null;
  return { frontmatter: match[1], body: match[2] };
}

function unquoteYamlScalar(raw) {
  const trimmed = String(raw || '').trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    if (trimmed.startsWith('"')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return trimmed.slice(1, -1);
      }
    }
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  return trimmed;
}

export function parsePendingEntry(content, fallbackSlug = '') {
  const split = splitFrontmatter(content);
  if (!split) return null;
  if (!/^aiDraftPending:\s*true\s*$/m.test(split.frontmatter)) return null;

  const dateMatch = split.frontmatter.match(/^date:\s*(\d{4}-\d{2}-\d{2})/m);
  const metaMatch = split.frontmatter.match(/^pendingDraftMeta:\s*\r?\n((?:[ \t]+.*\r?\n?)*)/m);
  const meta = {
    slug: fallbackSlug,
    title: fallbackSlug,
    tag: 'site-latest',
    repo: '',
    commits: [],
    readme_excerpt: '',
    isUpdate: false,
    originalDate: dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10),
  };

  if (metaMatch) {
    const lines = metaMatch[1].split(/\r?\n/);
    let inCommits = false;
    for (const line of lines) {
      if (!line.trim()) continue;
      if (inCommits) {
        const itemMatch = line.match(/^\s{4,}-\s+(.*)$/);
        if (itemMatch) {
          meta.commits.push(unquoteYamlScalar(itemMatch[1]));
          continue;
        }
        inCommits = false;
      }
      const kv = line.match(/^\s{2}([A-Za-z_][A-Za-z0-9_]*):\s*(.*)$/);
      if (!kv) continue;
      const [, key, rawVal] = kv;
      if (key === 'commits') {
        inCommits = true;
      } else if (key === 'slug') {
        meta.slug = unquoteYamlScalar(rawVal);
      } else if (key === 'title') {
        meta.title = unquoteYamlScalar(rawVal);
      } else if (key === 'tag') {
        meta.tag = unquoteYamlScalar(rawVal);
      } else if (key === 'repo') {
        meta.repo = unquoteYamlScalar(rawVal);
      } else if (key === 'readmeExcerpt') {
        meta.readme_excerpt = unquoteYamlScalar(rawVal);
      } else if (key === 'isUpdate') {
        meta.isUpdate = unquoteYamlScalar(rawVal) === 'true';
      } else if (key === 'originalDate') {
        meta.originalDate = unquoteYamlScalar(rawVal);
      }
    }
  }

  return meta;
}

export function stripPendingFrontmatterFields(markdown) {
  const split = splitFrontmatter(markdown);
  if (!split) return markdown;
  const cleanedFm = split.frontmatter
    .replace(/^aiDraftPending:.*\r?\n?/m, '')
    .replace(/^pendingDraftMeta:\s*\r?\n(?:[ \t]+.*\r?\n?)*/m, '')
    .trimEnd();
  return `---\n${cleanedFm}\n---\n${split.body}`;
}

export function findPendingLogEntries(logRootDir = path.resolve('src/content/log')) {
  if (!fs.existsSync(logRootDir)) return [];
  const pending = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name === 'index.md') {
        const content = fs.readFileSync(fullPath, 'utf8');
        const relSlug = path.relative(logRootDir, path.dirname(fullPath)).replace(/\\/g, '/');
        const meta = parsePendingEntry(content, relSlug);
        if (meta) {
          pending.push({ filePath: fullPath, slug: relSlug, meta });
        }
      }
    }
  }
  walk(logRootDir);
  return pending.sort((a, b) => a.filePath.localeCompare(b.filePath));
}

export async function backfillPendingLogs({
  logRootDir = path.resolve('src/content/log'),
  providers = null,
  intervalMs = DEFAULT_BACKFILL_INTERVAL_MS,
  sleep = defaultSleep,
} = {}) {
  const pending = findPendingLogEntries(logRootDir);
  const summary = { found: pending.length, updated: [], stoppedOnQuota: false, errors: [] };
  if (pending.length === 0) return summary;

  const activeProviders = providers || [createGeminiProvider()];
  const today = new Date().toISOString().slice(0, 10);

  for (let i = 0; i < pending.length; i++) {
    if (i > 0 && intervalMs > 0) {
      await sleep(intervalMs);
    }
    const { filePath, meta } = pending[i];
    const { systemPrompt, userPrompt } = buildLogPrompts({
      manifest: meta,
      originalDate: meta.originalDate || today,
      today,
      isUpdate: Boolean(meta.isUpdate),
    });
    try {
      const generated = await runProviderChain(activeProviders, systemPrompt, userPrompt);
      if (!generated.startsWith('---')) {
        throw new Error('Generated backfill response did not start with YAML frontmatter.');
      }
      const cleaned = stripPendingFrontmatterFields(generated);
      // Preserve any existing <details class="changelog"> block appended after placeholder creation.
      const existing = fs.readFileSync(filePath, 'utf8');
      const changelogMatch = existing.match(/(<details\b[^>]*class="[^"]*changelog[^"]*"[^>]*>[\s\S]*?<\/details>)/i);
      const finalBody =
        changelogMatch && !/<details\b[^>]*class="[^"]*changelog[^"]*"/i.test(cleaned)
          ? `${cleaned.trimEnd()}\n\n${changelogMatch[1].trim()}\n`
          : `${cleaned.trimEnd()}\n`;
      fs.writeFileSync(filePath, finalBody, 'utf8');
      summary.updated.push(filePath);
    } catch (err) {
      if (err instanceof DailyQuotaExhaustedError) {
        console.warn(`[draft-log-entry] Daily quota exhausted during backfill; stopping cleanly.`);
        summary.stoppedOnQuota = true;
        break;
      }
      summary.errors.push(`${filePath}: ${formatSafeError(err)}`);
    }
  }
  return summary;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--check-pending')) {
    const pending = findPendingLogEntries();
    console.log(JSON.stringify({ count: pending.length, files: pending.map((p) => p.slug) }));
    process.exit(0);
  }
  if (args.includes('--backfill')) {
    backfillPendingLogs()
      .then((summary) => {
        console.log(JSON.stringify(summary));
        process.exit(summary.errors.length > 0 && summary.updated.length === 0 ? 1 : 0);
      })
      .catch((err) => {
        console.error(formatSafeError(err));
        process.exit(1);
      });
  }
}
