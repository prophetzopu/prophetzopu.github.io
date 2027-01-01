#!/usr/bin/env node
// Validate the structure and conventions of every log entry.
// Astro/Zod remains the final authority; this catches the common mistakes
// before a build or publish.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  CONTENT_DIR,
  DATE_PATTERN,
  TAG_PATTERN,
  VALID_TYPES,
  getField,
  getList,
  isValidDate,
  relativePath,
  splitFrontmatter,
  today,
} from './lib/frontmatter.mjs';

const USAGE = `Usage:
  node .claude/skills/log-entry/scripts/validate-log.mjs [options]

Options:
  --slug <slug>  Only validate one root entry (and its archives)
  --strict       Treat warnings as failures
  -h, --help     Show this help
`;

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: false,
    options: {
      slug: { type: 'string' },
      strict: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
} catch (error) {
  console.error(`\n✖ ${error.message}\n`);
  console.error(USAGE);
  process.exit(1);
}

if (parsed.values.help) {
  console.log(USAGE);
  process.exit(0);
}

const strict = Boolean(parsed.values.strict);
const root = process.cwd();
const contentRoot = path.join(root, CONTENT_DIR);

function walk(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(fullPath));
    } else if (entry.isFile() && entry.name === 'index.md') {
      files.push(fullPath);
    }
  }
  return files;
}

function wordCount(value) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

let files;
try {
  files = walk(contentRoot).sort();
} catch {
  console.error(`\n✖ Could not read ${CONTENT_DIR} from ${root}. Run this from the project root.\n`);
  process.exit(1);
}

if (files.length === 0) {
  console.error(`\n✖ No entries found in ${CONTENT_DIR}.\n`);
  process.exit(1);
}

const slugFilter = parsed.values.slug?.replace(/^\/+|\/+$/g, '');
if (slugFilter && !/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/\d{4}-\d{2}-\d{2})?$/.test(slugFilter)) {
  console.error(`\n✖ Invalid --slug "${slugFilter}". Use a root slug like my-post.\n`);
  process.exit(1);
}

let entries = [];
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const slug = path
    .relative(contentRoot, file)
    .split(path.sep)
    .join('/')
    .replace(/\/index\.md$/, '')
    .replace(/^index\.md$/, '');
  const split = splitFrontmatter(text);
  entries.push({ file, slug, text, split });
}

if (slugFilter) {
  entries = entries.filter(
    (entry) => entry.slug === slugFilter || entry.slug.startsWith(`${slugFilter}/`),
  );
  if (entries.length === 0) {
    console.error(`\n✖ No entry found for slug "${slugFilter}".\n`);
    process.exit(1);
  }
}

const rootSlugs = new Set(entries.filter((entry) => !entry.slug.includes('/')).map((entry) => entry.slug));
const problems = [];
const todayDate = today();

function add(file, severity, message) {
  problems.push({ file, severity, message });
}

for (const entry of entries) {
  const { file, slug, split } = entry;

  if (!split) {
    add(file, 'error', 'Missing YAML frontmatter (file must start with ---).');
    continue;
  }

  const { frontmatter, body } = split;
  const segments = slug.split('/');
  const isArchive = segments.length > 1;

  if (segments.length === 1) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segments[0])) {
      add(file, 'error', `Invalid slug "${segments[0]}". Use lowercase kebab-case.`);
    }
  } else if (segments.length === 2) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segments[0])) {
      add(file, 'error', `Invalid parent slug "${segments[0]}". Use lowercase kebab-case.`);
    }
    if (!DATE_PATTERN.test(segments[1]) || !isValidDate(segments[1])) {
      add(file, 'error', `Archive directory "${segments[1]}" must be a valid YYYY-MM-DD date.`);
    }
  } else {
    add(file, 'error', `Nested too deeply ("${slug}"). Archives use <slug>/<YYYY-MM-DD>/index.md.`);
  }

  const title = getField(frontmatter, 'title');
  const date = getField(frontmatter, 'date');
  const summary = getField(frontmatter, 'summary');
  const type = getField(frontmatter, 'type');
  const updated = getField(frontmatter, 'updated');
  const versionOf = getField(frontmatter, 'versionOf');
  const tags = getList(frontmatter, 'tags');

  if (!title || !title.trim()) add(file, 'error', 'Missing required frontmatter field: title.');
  if (!summary || !summary.trim()) add(file, 'error', 'Missing required frontmatter field: summary.');
  if (!type || !VALID_TYPES.includes(type)) {
    add(file, 'error', `Missing or invalid required frontmatter field: type (expected one of: ${VALID_TYPES.join(', ')}).`);
  }
  if (!date) {
    add(file, 'error', 'Missing required frontmatter field: date.');
  } else if (!isValidDate(date)) {
    add(file, 'error', `Invalid date "${date}". Expected YYYY-MM-DD.`);
  }

  if (updated !== undefined) {
    if (!isValidDate(updated)) {
      add(file, 'error', `Invalid updated date "${updated}". Expected YYYY-MM-DD.`);
    } else if (date && isValidDate(date) && updated < date) {
      add(file, 'error', `updated (${updated}) is earlier than date (${date}).`);
    }
  }

  if (isArchive) {
    if (!versionOf) {
      add(file, 'error', 'Archived entry is missing versionOf: <root-slug>.');
    } else if (versionOf !== segments[0]) {
      add(file, 'error', `versionOf "${versionOf}" does not match parent "${segments[0]}".`);
    }
    if (!rootSlugs.has(segments[0])) {
      add(file, 'error', `Parent entry "${segments[0]}/index.md" does not exist.`);
    }
    if (segments[1] && date && date !== segments[1]) {
      add(file, 'error', `Archived date (${date}) must match directory date (${segments[1]}).`);
    }
    if (updated !== undefined) {
      add(
        file,
        'warning',
        'Archived entry has updated:; remove it so the version bar does not label it as current.',
      );
    }
  } else {
    if (versionOf) {
      if (versionOf === segments[0]) {
        add(file, 'error', 'Current entry must not set versionOf to itself. Move archives into a dated subdirectory.');
      } else if (!rootSlugs.has(versionOf)) {
        add(file, 'error', `versionOf target "${versionOf}/index.md" does not exist.`);
      }
    }
  }

  if (tags.length === 0) {
    add(file, 'warning', 'No tags. Tags power search; add 2-4 lowercase tags.');
  } else {
    for (const tag of tags) {
      if (!TAG_PATTERN.test(tag)) {
        add(file, 'error', `Invalid tag "${tag}". Use lowercase kebab-case, e.g. game-dev.`);
      }
    }
  }

  const bodyWithoutComments = body.replace(/<!--[\s\S]*?-->/g, '').trim();
  if (!bodyWithoutComments) {
    add(file, 'error', 'Body is empty.');
  }
  if (/<!--\s*TODO\b|^TODO:/im.test(body)) {
    add(file, 'error', 'Body still contains a TODO placeholder.');
  }
  if (summary && /^TODO\b/i.test(summary)) {
    add(file, 'error', 'Summary still contains a TODO placeholder.');
  }
  if (bodyWithoutComments && wordCount(bodyWithoutComments) < 10) {
    add(file, 'warning', 'Body is very short (under 10 words).');
  }
  if (date && isValidDate(date) && date > todayDate) {
    add(file, 'warning', `Date ${date} is in the future.`);
  }
}

const errors = problems.filter((problem) => problem.severity === 'error');
const warnings = problems.filter((problem) => problem.severity === 'warning');

const byFile = new Map();
for (const problem of problems) {
  if (!byFile.has(problem.file)) byFile.set(problem.file, []);
  byFile.get(problem.file).push(problem);
}

console.log(`\nLog entry validation — ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}`);
console.log(`Content root: ${CONTENT_DIR}`);
if (slugFilter) console.log(`Scope: ${slugFilter}`);
console.log('');

if (problems.length === 0) {
  console.log('✔ All entries look valid.\n');
  process.exit(0);
}

for (const [file, fileProblems] of byFile) {
  console.log(relativePath(root, file));
  for (const problem of fileProblems) {
    const marker = problem.severity === 'error' ? '✖ error' : '⚠ warning';
    console.log(`  ${marker}: ${problem.message}`);
  }
  console.log('');
}

console.log(
  `${errors.length} error${errors.length === 1 ? '' : 's'}, ` +
    `${warnings.length} warning${warnings.length === 1 ? '' : 's'}`,
);
console.log('Astro/Zod remains the final check — run `npm run build` after fixes.\n');

const failed = errors.length > 0 || (strict && warnings.length > 0);
process.exit(failed ? 1 : 0);
