#!/usr/bin/env node
// Verify that published pages are live on GitHub Pages.
// GitHub Pages can take a minute to update, so this retries by default.

import { parseArgs } from 'node:util';

const DEFAULT_BASE = process.env.SITE_URL || 'https://prophetzopu.github.io';

const USAGE = `Usage:
  node .claude/skills/publish-site/scripts/verify-publish.mjs [paths...] [options]

Paths are site-relative, e.g. /log/my-post/ or /my-game/. Defaults to /.

Options:
  --base <url>       Site base URL (default: ${DEFAULT_BASE})
  --retries <n>      Attempts per path (default: 6)
  --delay <ms>       Delay between attempts (default: 5000)
  --contains <text>  Also require this text in every page checked
  -h, --help         Show this help

Environment:
  SITE_URL           Overrides the default base URL
`;

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      base: { type: 'string' },
      retries: { type: 'string' },
      delay: { type: 'string' },
      contains: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
} catch (error) {
  console.error(`\n✖ ${error.message}\n`);
  console.error(USAGE);
  process.exit(1);
}

const { values, positionals } = parsed;
if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

const base = (values.base ?? DEFAULT_BASE).replace(/\/+$/, '');
const retries = Math.max(1, Number.parseInt(values.retries ?? '6', 10) || 6);
const delay = Math.max(0, Number.parseInt(values.delay ?? '5000', 10) || 0);
const paths = positionals.length > 0 ? positionals : ['/'];

function toUrl(sitePath) {
  const clean = sitePath.startsWith('/') ? sitePath : `/${sitePath}`;
  return `${base}${clean}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function check(url) {
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      cache: 'no-store',
      headers: {
        'cache-control': 'no-cache',
        'user-agent': 'slop-garden-publish-verify',
      },
    });

    if (response.status !== 200) {
      return { ok: false, status: response.status };
    }

    if (values.contains) {
      const body = await response.text();
      if (!body.includes(values.contains)) {
        return { ok: false, status: response.status, missing: values.contains };
      }
    }

    return { ok: true, status: response.status, finalUrl: response.url };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

console.log(`\nVerifying ${base}\n`);

let failures = 0;

for (const sitePath of paths) {
  const url = toUrl(sitePath);
  let result;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    if (attempt > 1) {
      console.log(`  waiting ${delay}ms before retry ${attempt}/${retries}...`);
      await sleep(delay);
    }

    result = await check(url);
    if (result.ok) break;
  }

  if (result?.ok) {
    console.log(`✔ ${result.status} ${url}`);
    if (result.finalUrl && result.finalUrl !== url) {
      console.log(`  resolved to ${result.finalUrl}`);
    }
  } else {
    failures += 1;
    const detail = result?.missing
      ? `missing expected text: ${result.missing}`
      : result?.status
        ? `HTTP ${result.status}`
        : result?.error ?? 'unknown error';
    console.error(`✖ ${url} — ${detail}`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} path${failures === 1 ? '' : 's'} failed verification.\n`);
  process.exit(1);
}

console.log('\n✔ All published paths are live.\n');
