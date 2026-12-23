/**
 * Drafts or refreshes a Slop Garden log entry using a local OpenAI-compatible
 * llama-server when available, with automatic single-attempt fallback to the
 * Gemini API. Follows the frontmatter schema and voice rules from
 * .claude/skills/log-entry/.
 */
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_LOCAL_LLAMA_MODEL = 'gemma4-26b-triage';
const DEFAULT_LOCAL_TIMEOUT_MS = 45000;
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

function getLocalLlamaUrl() {
  return (process.env.LOCAL_LLAMA_URL || '').trim();
}

function getLocalLlamaModel() {
  return (process.env.LOCAL_LLAMA_MODEL || DEFAULT_LOCAL_LLAMA_MODEL).trim();
}

function getLocalTimeoutMs() {
  const parsed = Number(process.env.LOCAL_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_LOCAL_TIMEOUT_MS;
}

function getGeminiModel() {
  return (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
}

export function canTryLocalLlama() {
  return (
    process.env.RUNNER_ENVIRONMENT !== 'github-hosted' &&
    process.env.FORCE_GEMINI_FALLBACK !== 'true' &&
    Boolean(getLocalLlamaUrl())
  );
}

function stripMarkdownFences(text) {
  return text.replace(/^```(?:markdown|md)?\n/i, '').replace(/\n```$/, '').trim();
}

function formatSafeError(err) {
  if (!err) return 'unknown error';
  const name = err.name || 'Error';
  const message = err.message || String(err);
  return `${name}: ${message}`;
}

export async function callLocalLlama(systemPrompt, userPrompt) {
  const baseUrl = getLocalLlamaUrl().replace(/\/$/, '');
  const model = getLocalLlamaModel();
  const timeoutMs = getLocalTimeoutMs();
  const apiKey = process.env.LLAMA_API_KEY;

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const messages = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: userPrompt });

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.4,
      max_tokens: 1024,
    }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content?.trim() || '';
  if (!text) {
    throw new Error('empty completion text');
  }

  console.log(`[draft-log-entry] provider=local model=${model}`);
  return stripMarkdownFences(text);
}

export async function callGeminiFlashLite(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not set');
  }
  const model = getGeminiModel();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API request failed (HTTP ${res.status})`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  if (!text) {
    throw new Error('Gemini API returned empty completion text');
  }

  console.log(`[draft-log-entry] provider=gemini model=${model}`);
  return stripMarkdownFences(text);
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

export async function draftLogEntry({ manifest, logDir, logPath, isUpdate }) {
  const today = new Date().toISOString().slice(0, 10);
  const logSlug = manifest.log_slug || manifest.slug;
  const title = manifest.title || manifest.slug;

  let originalDate = today;
  if (isUpdate && fs.existsSync(logPath)) {
    originalDate = archiveExistingEntry(logDir, logPath, logSlug);
  }

  const systemPrompt =
    'You are writing a blog post for "Slop Garden" (an Astro static site). Output ONLY the complete Markdown file including YAML frontmatter (no surrounding code fences).';

  const userPrompt = `Strict rules (from .claude/skills/log-entry/SKILL.md):
1. YAML frontmatter fields:
   - title: Human-readable title (e.g. "${title} — Build & Deploy")
   - date: ${originalDate} (unquoted YYYY-MM-DD)
   ${isUpdate ? `- updated: ${today} (unquoted YYYY-MM-DD)` : ''}
   - summary: One concrete sentence (no quotes needed unless it contains a colon)
   - tags: YAML list of 2-4 short, lowercase kebab-case tags (reuse from: ai, game, game-dev, threejs, phaser, typescript, canvas, prototype, story, stealth, action, rpg, react, tool, meta, site, workflow, tutorial)
2. Voice: First person ("I built..."), direct, specific, honest. No marketing hype or filler.
3. Structure:
   - Open with what it is and what the core loop/purpose is.
   - Focus on the game/app itself (gameplay, features, and technical choices from readme_excerpt); ignore CI/CD, GitHub Actions, or release-workflow setup commits.
   - Use ## headings (never #) and concise bullet lists for features or notable technical choices.
   - End with a root-absolute play/launch link: [Play ${title} →](/${manifest.slug})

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

  let markdown = '';
  if (canTryLocalLlama()) {
    try {
      markdown = await callLocalLlama(systemPrompt, userPrompt);
      if (!markdown.startsWith('---')) {
        throw new Error('local response did not start with YAML frontmatter');
      }
    } catch (err) {
      console.warn(
        `[draft-log-entry] local llama failed model=${getLocalLlamaModel()} reason="${formatSafeError(err)}"; falling back to gemini.`
      );
      markdown = '';
    }
  }

  if (!markdown) {
    if (!process.env.GEMINI_API_KEY) {
      console.warn('GEMINI_API_KEY not set; writing deterministic fallback log entry.');
      const frontmatter = [
        '---',
        `title: ${title} — Build & Deploy`,
        `date: ${originalDate}`,
        ...(isUpdate ? [`updated: ${today}`] : []),
        `summary: Built and deployed ${title} (${manifest.tag}).`,
        'tags:',
        '  - project',
        '  - web',
        '---',
      ].join('\n');

      const commits = (manifest.commits || []).slice(0, 8).map((c) => `- ${c}`).join('\n');
      const body = `\nDeployed **${title}** (\`${manifest.tag}\`).\n\n${commits ? `## Recent Changes\n\n${commits}\n\n` : ''}[Play ${title} →](/${manifest.slug})\n`;
      fs.mkdirSync(logDir, { recursive: true });
      fs.writeFileSync(logPath, `${frontmatter}\n${body}`, 'utf8');
      return;
    }

    const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;
    markdown = await callGeminiFlashLite(fullPrompt);
    if (!markdown.startsWith('---')) {
      throw new Error('Gemini API response did not start with YAML frontmatter.');
    }
  }

  fs.mkdirSync(logDir, { recursive: true });
  fs.writeFileSync(logPath, `${markdown}\n`, 'utf8');
}
