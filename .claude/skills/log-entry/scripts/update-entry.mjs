#!/usr/bin/env node
// Archive the current version of a log entry and prepare a new current version.
//
// Result:
//   src/content/log/<slug>/index.md                  <- current (updated: <date>)
//   src/content/log/<slug>/<old-version-date>/index.md <- snapshot (versionOf: <slug>)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  CONTENT_DIR,
  assertInsideContent,
  entryUrl,
  fileExists,
  getField,
  isValidDate,
  logPath,
  normalizeTags,
  relativePath,
  removeField,
  serializeFrontmatter,
  setField,
  setList,
  splitFrontmatter,
  today,
  validateSlug,
  validateTags,
  yamlScalar,
} from './lib/frontmatter.mjs';

const USAGE = `Usage:
  node .claude/skills/log-entry/scripts/update-entry.mjs <slug> [options]

Archives the current index.md into <slug>/<old-version-date>/index.md (with
versionOf: <slug>) and sets updated: on the current entry. Then rewrite the
current body/frontmatter to describe the new state.

Options:
  --date <YYYY-MM-DD>          New "updated" date (default: today)
  --archive-date <YYYY-MM-DD>  Override the archived snapshot date
  --title <text>               Update the current title
  --summary <text>             Update the current summary
  --tags <a,b,c>               Replace the current tags
  --body <text>                Replace the current body
  --body-file <path>           Read the new current body from a file
  -h, --help                   Show this help

Example:
  node .claude/skills/log-entry/scripts/update-entry.mjs flyborg-build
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
      date: { type: 'string' },
      'archive-date': { type: 'string' },
      title: { type: 'string' },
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

const root = process.cwd();
const currentPath = logPath(root, slug);

if (!fileExists(currentPath)) {
  fail(
    `No current entry at src/content/log/${slug}/index.md. ` +
      `Create one first with new-entry.mjs.`,
  );
}

const currentText = readFileSync(currentPath, 'utf8');
const current = splitFrontmatter(currentText);
if (!current) fail(`Missing YAML frontmatter in ${relativePath(root, currentPath)}.`);

if (getField(current.frontmatter, 'versionOf')) {
  fail(`${slug} is an archived entry. Run this command against the root slug instead.`);
}

const originalDate = getField(current.frontmatter, 'date');
if (!originalDate || !isValidDate(originalDate)) {
  fail(`Current entry has a missing or invalid date. Fix frontmatter or run validate-log.mjs.`);
}

const oldUpdated = getField(current.frontmatter, 'updated');
if (oldUpdated !== undefined && !isValidDate(oldUpdated)) {
  fail(`Current entry has an invalid updated date: "${oldUpdated}".`);
}

const oldVersionDate = oldUpdated || originalDate;
const newDate = values.date ?? today();
if (!isValidDate(newDate)) fail(`Invalid --date "${newDate}". Expected YYYY-MM-DD.`);
if (newDate < oldVersionDate) {
  fail(
    `New updated date ${newDate} is earlier than the current version date ${oldVersionDate}. ` +
      `Pass --date to set the correct date.`,
  );
}

const archiveDate = values['archive-date'] ?? oldVersionDate;
if (!isValidDate(archiveDate)) {
  fail(`Invalid --archive-date "${archiveDate}". Expected YYYY-MM-DD.`);
}

const archiveDir = path.join(root, CONTENT_DIR, slug, archiveDate);
const archivePath = path.join(archiveDir, 'index.md');

if (fileExists(archivePath)) {
  fail(
    `Archive already exists at ${relativePath(root, archivePath)}. ` +
      `Pass --archive-date to choose another snapshot date.`,
  );
}

const tags = values.tags ? normalizeTags(values.tags) : [];
if (values.tags && tags.length === 0) {
  fail('--tags was provided but no tags were parsed.');
}
const badTags = validateTags(tags);
if (badTags.length > 0) {
  fail(`Invalid tag(s): ${badTags.join(', ')}. Use lowercase kebab-case, e.g. game-dev.`);
}

// 1. Preserve the old version as an archived snapshot. Archived entries get
// versionOf, use the snapshot date as their date, and lose "updated" so the
// version bar labels them as archives instead of current.
let archivedFrontmatter = setField(current.frontmatter, 'date', archiveDate);
archivedFrontmatter = removeField(archivedFrontmatter, 'updated');
archivedFrontmatter = setField(archivedFrontmatter, 'versionOf', slug);

assertInsideContent(root, archivePath);
mkdirSync(archiveDir, { recursive: true });
writeFileSync(archivePath, serializeFrontmatter(archivedFrontmatter, current.body), 'utf8');

// 2. Point the current entry at the new version. The body stays put until the
// author rewrites it.
let currentFrontmatter = setField(current.frontmatter, 'updated', newDate, { after: 'date' });
if (values.title?.trim()) {
  currentFrontmatter = setField(currentFrontmatter, 'title', yamlScalar(values.title.trim()));
}
if (values.summary?.trim()) {
  currentFrontmatter = setField(currentFrontmatter, 'summary', yamlScalar(values.summary.trim()));
}
if (values.tags) {
  currentFrontmatter = setList(currentFrontmatter, 'tags', tags);
}

let currentBody = current.body;
if (values['body-file']) {
  const bodyPath = path.resolve(root, values['body-file']);
  if (!fileExists(bodyPath)) fail(`Body file not found: ${values['body-file']}`);
  currentBody = readFileSync(bodyPath, 'utf8');
} else if (values.body) {
  currentBody = values.body;
}

assertInsideContent(root, currentPath);
writeFileSync(currentPath, serializeFrontmatter(currentFrontmatter, currentBody), 'utf8');

console.log(`\n✔ Archived the previous version to ${relativePath(root, archivePath)}`);
console.log(`✔ Updated current entry: ${relativePath(root, currentPath)}`);
console.log(`  URL: ${entryUrl(slug)}`);
console.log(`  Old version date: ${archiveDate}`);
console.log(`  New updated date: ${newDate}`);
console.log('\nNext:');
console.log(`  1. Rewrite the current body in ${relativePath(root, currentPath)}.`);
console.log(`  2. Adjust summary/tags if the update changed the story.`);
console.log(`  3. Run: node .claude/skills/log-entry/scripts/validate-log.mjs --strict --slug ${slug}`);
console.log('  4. Run: npm run build');
