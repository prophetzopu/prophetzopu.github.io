#!/usr/bin/env node
// Scaffold a new log entry: src/content/log/<slug>/index.md

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  CONTENT_DIR,
  VALID_TYPES,
  assertInsideContent,
  buildFrontmatter,
  entryUrl,
  fileExists,
  isValidDate,
  logPath,
  normalizeTags,
  relativePath,
  serializeFrontmatter,
  titleFromSlug,
  today,
  validateSlug,
  validateTags,
} from './lib/frontmatter.mjs';

const USAGE = `Usage:
  node .claude/skills/log-entry/scripts/new-entry.mjs <slug> --type <game|tool|reference|post> --summary "..." [options]

Options:
  --title <text>        Entry title (default: title-cased slug)
  --date <YYYY-MM-DD>   Publication date (default: today)
  --type <type>         Required classification: game | tool | reference | post
  --topic <text>        Optional topic group (used for reference entries)
  --summary <text>      One-sentence summary (required)
  --tags <a,b,c>        Comma-separated tags (recommended)
  --body <text>         Entry body
  --body-file <path>    Read the entry body from a file
  -h, --help            Show this help

Example:
  node .claude/skills/log-entry/scripts/new-entry.mjs my-new-post \\
    --type post --summary "What this entry is about." --tags meta,site
`;

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  console.error(USAGE);
  process.exit(1);
}

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      title: { type: 'string' },
      date: { type: 'string' },
      type: { type: 'string' },
      topic: { type: 'string' },
      summary: { type: 'string' },
      tags: { type: 'string' },
      body: { type: 'string' },
      'body-file': { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
} catch (error) {
  fail(error.message);
}

const { values, positionals } = parsed;

if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

const slug = positionals[0];
if (!slug) fail('Missing <slug>.');
if (positionals.length > 1) fail(`Unexpected arguments: ${positionals.slice(1).join(' ')}`);

try {
  validateSlug(slug);
} catch (error) {
  fail(error.message);
}

const date = values.date ?? today();
if (!isValidDate(date)) fail(`Invalid --date "${date}". Expected YYYY-MM-DD.`);

const type = values.type?.trim().toLowerCase();
if (!type || !VALID_TYPES.includes(type)) {
  fail(`Missing or invalid --type "${values.type ?? ''}". Expected one of: ${VALID_TYPES.join(', ')}.`);
}

if (!values.summary || !values.summary.trim()) {
  fail('Missing --summary. Every entry needs a one-sentence summary.');
}

const tags = normalizeTags(values.tags);
const badTags = validateTags(tags);
if (badTags.length > 0) {
  fail(`Invalid tag(s): ${badTags.join(', ')}. Use lowercase kebab-case, e.g. game-dev.`);
}

const root = process.cwd();
const target = logPath(root, slug);

if (fileExists(target) || fileExists(path.dirname(target))) {
  fail(
    `src/content/log/${slug} already exists. To update an existing entry, run:\n` +
      `  node .claude/skills/log-entry/scripts/update-entry.mjs ${slug}`,
  );
}

let body = '';
if (values['body-file']) {
  const bodyPath = path.resolve(root, values['body-file']);
  if (!fileExists(bodyPath)) fail(`Body file not found: ${values['body-file']}`);
  body = readFileSync(bodyPath, 'utf8');
} else if (values.body) {
  body = values.body;
} else {
  body = '<!-- TODO: write the entry body. -->\n';
}

const frontmatter = buildFrontmatter({
  title: values.title?.trim() || titleFromSlug(slug),
  date,
  summary: values.summary.trim(),
  type,
  topic: values.topic?.trim() || undefined,
  tags,
});

assertInsideContent(root, target);
mkdirSync(path.dirname(target), { recursive: true });
writeFileSync(target, serializeFrontmatter(frontmatter, body), 'utf8');

console.log(`\n✔ Created ${relativePath(root, target)}`);
console.log(`  URL: ${entryUrl(slug)}`);
console.log(`  Title: ${values.title?.trim() || titleFromSlug(slug)}`);
console.log(`  Date: ${date}`);
console.log(`  Type: ${type}`);
console.log(`  Tags: ${tags.length > 0 ? tags.join(', ') : '(none — add tags before publishing)'}`);
console.log('\nNext:');
console.log(`  1. Replace the body placeholder in ${relativePath(root, target)}.`);
console.log(`  2. Run: node .claude/skills/log-entry/scripts/validate-log.mjs --strict --slug ${slug}`);
console.log('  3. Run: npm run build');
