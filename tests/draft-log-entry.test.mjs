import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  DEFAULT_MODEL_CHAIN,
  DailyQuotaExhaustedError,
  backfillPendingLogs,
  buildPlaceholderLogEntry,
  classifyGeminiError,
  createGeminiProvider,
  draftLogEntry,
  findPendingLogEntries,
  parsePendingEntry,
  runProviderChain,
  stripPendingFrontmatterFields,
} from '../scripts/draft-log-entry.mjs';

function jsonResponse(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

test('PerDay 429 fails fast with 0 retries and ignores RetryInfo.retryDelay', async () => {
  const errBody = {
    error: {
      code: 429,
      status: 'RESOURCE_EXHAUSTED',
      message: 'Quota exceeded.',
      details: [
        {
          '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
          violations: [
            {
              quotaMetric: 'generativelanguage.googleapis.com/generate_content_free_tier_requests',
              quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier',
            },
          ],
        },
        {
          '@type': 'type.googleapis.com/google.rpc.RetryInfo',
          retryDelay: '34s',
        },
      ],
    },
  };

  let calls = 0;
  const sleeps = [];
  const provider = createGeminiProvider({
    apiKey: 'secret-test-key-abc',
    model: 'gemini-3.5-flash-lite',
    maxRetries: 3,
    fetchImpl: async () => {
      calls += 1;
      return jsonResponse(429, errBody);
    },
    sleep: async (ms) => {
      sleeps.push(ms);
    },
  });

  await assert.rejects(
    () => provider.generate('sys', 'user'),
    (err) => {
      assert.ok(err instanceof DailyQuotaExhaustedError);
      assert.equal(err.quotaId, 'GenerateRequestsPerDayPerProjectPerModel-FreeTier');
      assert.ok(!err.message.includes('secret-test-key-abc'));
      return true;
    }
  );
  assert.equal(calls, 1);
  assert.deepEqual(sleeps, []);
});

test('PerMinute 429 retries with bounded backoff respecting RetryInfo floor', async () => {
  const errBody = {
    error: {
      code: 429,
      message: 'Rate limit exceeded',
      details: [
        {
          '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
          violations: [{ quotaId: 'GenerateRequestsPerMinutePerProject' }],
        },
        {
          '@type': 'type.googleapis.com/google.rpc.RetryInfo',
          retryDelay: '8s',
        },
      ],
    },
  };

  let calls = 0;
  const sleeps = [];
  const provider = createGeminiProvider({
    apiKey: 'test-key',
    model: 'gemini-3.5-flash-lite',
    maxRetries: 3,
    retryBudgetMs: 45000,
    baseDelayMs: 2000,
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) return jsonResponse(429, errBody);
      return jsonResponse(200, {
        candidates: [{ content: { parts: [{ text: '---\ntitle: OK\n---\nBody' }] } }],
      });
    },
    sleep: async (ms) => {
      sleeps.push(ms);
    },
    now: () => 0,
    rng: () => 0.5,
  });

  const out = await provider.generate('sys', 'user');
  assert.match(out, /^---/);
  assert.equal(calls, 2);
  assert.deepEqual(sleeps, [8000]);
});

test('PerMinute retry stops immediately when retryDelay exceeds CI budget', async () => {
  const errBody = {
    error: {
      code: 429,
      message: 'Rate limit exceeded',
      details: [
        {
          '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
          violations: [{ quotaId: 'GenerateRequestsPerMinutePerProject' }],
        },
        {
          '@type': 'type.googleapis.com/google.rpc.RetryInfo',
          retryDelay: '90s',
        },
      ],
    },
  };
  let calls = 0;
  const sleeps = [];
  const provider = createGeminiProvider({
    apiKey: 'test-key',
    model: 'gemini-3.5-flash-lite',
    maxRetries: 3,
    retryBudgetMs: 45000,
    fetchImpl: async () => {
      calls += 1;
      return jsonResponse(429, errBody);
    },
    sleep: async (ms) => sleeps.push(ms),
    now: () => 0,
  });

  await assert.rejects(() => provider.generate('sys', 'user'));
  assert.equal(calls, 1);
  assert.deepEqual(sleeps, []);
});

test('Provider chain falls through cleanly when primary fails', async () => {
  const primary = {
    name: 'gemini',
    isConfigured: () => true,
    generate: async () => {
      throw new DailyQuotaExhaustedError('quota hit');
    },
  };
  const fallback = {
    name: 'openrouter',
    isConfigured: () => true,
    generate: async () => '---\ntitle: Fallback\n---\nOK',
  };
  const res = await runProviderChain([primary, fallback], 'sys', 'user');
  assert.match(res, /Fallback/);
});

test('draftLogEntry writes placeholder with aiDraftPending: true on daily quota', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'log-draft-'));
  try {
    const logDir = path.join(tmpDir, 'demo-game');
    const logPath = path.join(logDir, 'index.md');
    const manifest = {
      slug: 'demo-game',
      title: 'Demo Game',
      tag: 'v1.0.0',
      repo: 'prophet-zopu/demo-game',
      commits: ['abc123 feat: add jump'],
      readme_excerpt: 'A tiny platformer.',
    };
    const quotaProvider = {
      name: 'gemini',
      isConfigured: () => true,
      generate: async () => {
        throw new DailyQuotaExhaustedError('PerDay hit');
      },
    };

    const result = await draftLogEntry({
      manifest,
      logDir,
      logPath,
      isUpdate: false,
      providers: [quotaProvider],
    });
    assert.equal(result.usedPlaceholder, true);
    const written = fs.readFileSync(logPath, 'utf8');
    assert.match(written, /^aiDraftPending:\s*true$/m);
    const meta = parsePendingEntry(written, 'demo-game');
    assert.equal(meta.slug, 'demo-game');
    assert.equal(meta.tag, 'v1.0.0');
    assert.deepEqual(meta.commits, ['abc123 feat: add jump']);
    assert.equal(meta.readme_excerpt, 'A tiny platformer.');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('backfillPendingLogs regenerates pending entries, clears flags, preserves changelog, and stops on quota', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'log-backfill-'));
  try {
    const dirA = path.join(tmpDir, 'alpha');
    const dirB = path.join(tmpDir, 'beta');
    fs.mkdirSync(dirA, { recursive: true });
    fs.mkdirSync(dirB, { recursive: true });

    const placeholderA =
      buildPlaceholderLogEntry({
        manifest: { slug: 'alpha', title: 'Alpha', tag: 'v1.0.0', commits: ['c1 init'] },
        originalDate: '2026-12-28',
      }) + '\n<details class="changelog">\n<summary>Changelog</summary>\n\n### v1.0.0\n- c1 init\n\n</details>\n';
    const placeholderB = buildPlaceholderLogEntry({
      manifest: { slug: 'beta', title: 'Beta', tag: 'v1.0.0', commits: ['c2 init'] },
      originalDate: '2026-12-28',
    });

    fs.writeFileSync(path.join(dirA, 'index.md'), placeholderA, 'utf8');
    fs.writeFileSync(path.join(dirB, 'index.md'), placeholderB, 'utf8');

    assert.equal(findPendingLogEntries(tmpDir).length, 2);

    let callCount = 0;
    const sleeps = [];
    const provider = {
      name: 'gemini',
      isConfigured: () => true,
      generate: async () => {
        callCount += 1;
        if (callCount === 1) {
          return '---\ntitle: Alpha — Build & Deploy\ndate: 2026-12-28\nsummary: Polished alpha game.\ntags:\n  - game\n---\n\nI built Alpha.\n\n[Play Alpha →](/alpha)';
        }
        throw new DailyQuotaExhaustedError('PerDay hit on second item');
      },
    };

    const summary = await backfillPendingLogs({
      logRootDir: tmpDir,
      providers: [provider],
      intervalMs: 4500,
      sleep: async (ms) => sleeps.push(ms),
    });

    assert.equal(summary.found, 2);
    assert.equal(summary.updated.length, 1);
    assert.equal(summary.stoppedOnQuota, true);
    assert.deepEqual(sleeps, [4500]);

    const updatedA = fs.readFileSync(path.join(dirA, 'index.md'), 'utf8');
    assert.ok(!/aiDraftPending/.test(updatedA));
    assert.ok(!/pendingDraftMeta/.test(updatedA));
    assert.match(updatedA, /I built Alpha\./);
    assert.match(updatedA, /<details class="changelog">/);

    // Beta remains pending for the next post-reset run.
    assert.equal(findPendingLogEntries(tmpDir).length, 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('stripPendingFrontmatterFields leaves normal frontmatter intact', () => {
  const cleaned = stripPendingFrontmatterFields(
    '---\ntitle: Test\naiDraftPending: true\npendingDraftMeta:\n  slug: "test"\n  commits:\n    - "a"\nsummary: Hi\n---\n\nBody\n'
  );
  assert.ok(!/aiDraftPending/.test(cleaned));
  assert.ok(!/pendingDraftMeta/.test(cleaned));
  assert.match(cleaned, /title: Test/);
  assert.match(cleaned, /summary: Hi/);
  assert.match(cleaned, /Body/);
});

test('DEFAULT_MODEL_CHAIN cascades on PerDay 429 before raising DailyQuotaExhaustedError and strips sampling params', async () => {
  const seenUrls = [];
  const seenBodies = [];
  const perDayBody = {
    error: {
      code: 429,
      message: 'Quota exceeded.',
      details: [
        {
          '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
          violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }],
        },
        { '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '34s' },
      ],
    },
  };
  const provider = createGeminiProvider({
    apiKey: 'test-key',
    fetchImpl: async (url, init) => {
      seenUrls.push(String(url));
      seenBodies.push(JSON.parse(init.body));
      if (seenUrls.length < 3) return jsonResponse(429, perDayBody);
      return jsonResponse(200, {
        candidates: [{ content: { parts: [{ text: '---\ntitle: Cascaded\n---\nOK' }] } }],
      });
    },
    sleep: async () => {},
  });

  const out = await provider.generate('sys', 'short user prompt');
  assert.match(out, /Cascaded/);
  assert.deepEqual(
    seenUrls.map((u) => decodeURIComponent(u.split('/models/')[1].split(':')[0])),
    ['gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemini-3.1-flash-lite']
  );
  for (const b of seenBodies) {
    assert.equal(b.generationConfig?.temperature, undefined);
    assert.equal(b.generationConfig?.topP, undefined);
    assert.equal(b.generationConfig?.topK, undefined);
  }
  assert.deepEqual([...DEFAULT_MODEL_CHAIN], [
    'gemma-4-26b-a4b-it',
    'gemma-4-31b-it',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash-lite',
  ]);
});

test('Gemma 4 12K token gate bypasses straight to gemini-3.1-flash-lite on large prompts', async () => {
  const seenModels = [];
  const provider = createGeminiProvider({
    apiKey: 'test-key',
    fetchImpl: async (url) => {
      seenModels.push(decodeURIComponent(String(url).split('/models/')[1].split(':')[0]));
      return jsonResponse(200, {
        candidates: [{ content: { parts: [{ text: '---\ntitle: Large\n---\nOK' }] } }],
      });
    },
  });
  const bigPrompt = 'x'.repeat(12500 * 4);
  const out = await provider.generate('sys', bigPrompt);
  assert.match(out, /Large/);
  assert.deepEqual(seenModels, ['gemini-3.1-flash-lite']);
});
