#!/usr/bin/env node
// Preflight before publishing: validate content, show pending changes, and
// build the site. Publishing itself is handled by scripts/publish.sh.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const USAGE = `Usage:
  node .claude/skills/publish-site/scripts/preflight.mjs [options]

Options:
  --skip-build    Skip the Astro build (validation + git status only)
  --no-validate   Skip log-entry validation
  --no-style-check  Skip the standalone-page scoped-style check
  --strict        Make content warnings fail validation
  -h, --help      Show this help
`;

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: false,
    options: {
      'skip-build': { type: 'boolean' },
      'no-validate': { type: 'boolean' },
      'no-style-check': { type: 'boolean' },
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

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const gitRoot = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
const root =
  gitRoot.status === 0 && gitRoot.stdout.trim()
    ? gitRoot.stdout.trim()
    : path.resolve(scriptDir, '../../../..');

process.chdir(root);

function run(command, args, options = {}) {
  return spawnSync(command, args, { cwd: root, stdio: 'inherit', ...options });
}

function capture(command, args) {
  return spawnSync(command, args, { cwd: root, encoding: 'utf8' });
}

function walkFiles(dir, extension) {
  const files = [];
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full, extension));
    } else if (entry.isFile() && entry.name.endsWith(extension)) {
      files.push(full);
    }
  }
  return files;
}

// Astro scopes plain <style> blocks by default. Standalone pages that build DOM
// at runtime (innerHTML/createElement/append, etc.) lose those styles in the
// built output because injected elements never get the data-astro-cid attribute.
// This catches the pattern at the source level so it fails before publishing.
function findScopedStandaloneStyles() {
  const pagesDir = path.join(root, 'src', 'pages');
  const runtimeDom = /innerHTML|insertAdjacentHTML|insertAdjacentElement|createContextualFragment|replaceChildren|createElement\s*\(|\bappend\s*\(|appendChild\s*\(|document\.write\s*\(/;
  const problems = [];

  for (const file of walkFiles(pagesDir, '.astro')) {
    const source = readFileSync(file, 'utf8');
    if (!/<!doctype html>/i.test(source)) continue; // only full-document standalone pages
    if (!runtimeDom.test(source)) continue; // no runtime-injected DOM to style

    const styles = source.matchAll(/<style\b([^>]*)>/gi);
    let hasBareStyle = false;
    for (const match of styles) {
      const attrs = match[1] || '';
      if (/\bis:(global|inline)\b/.test(attrs)) continue;
      hasBareStyle = true;
      break;
    }
    if (hasBareStyle) problems.push(path.relative(root, file));
  }

  return problems;
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const node = process.execPath;

console.log('\nPublish preflight');
console.log(`Repo: ${root}\n`);

let failed = false;

if (!parsed.values['no-validate']) {
  const validator = path.join(root, '.claude', 'skills', 'log-entry', 'scripts', 'validate-log.mjs');
  if (!existsSync(validator)) {
    console.log('⚠ log-entry validator not found; skipping content validation.\n');
  } else {
    console.log('Validating log entries...');
    const validatorArgs = parsed.values.strict ? [validator, '--strict'] : [validator];
    const result = run(node, validatorArgs);
    if (result.status !== 0) {
      console.error('\n✖ Log entry validation failed. Fix the errors above before publishing.\n');
      failed = true;
    } else {
      console.log('');
    }
  }
}

if (!parsed.values['no-style-check']) {
  console.log('Checking standalone page styles...');
  const styleProblems = findScopedStandaloneStyles();
  if (styleProblems.length) {
    console.error('✖ Plain <style> block(s) on standalone pages that build DOM at runtime:');
    for (const file of styleProblems) console.error(`    ${file}`);
    console.error('');
    console.error('  Astro scopes <style> blocks, so elements injected via innerHTML/');
    console.error('  createElement/append never get the data-astro-cid attribute and lose');
    console.error('  their styles in the built site (buttons/overlays look unstyled).');
    console.error('  Fix: change the block to <style is:global> (or is:inline).');
    console.error('  See AGENTS.md → "Publishing external web projects".');
    console.error('  If a block is intentionally scoped, rerun with --no-style-check.\n');
    failed = true;
  } else {
    console.log('  ✔ No scoped-style issues on standalone pages.\n');
  }
}

const status = capture('git', ['status', '--short']);
const branch = capture('git', ['branch', '--show-current']);
const latest = capture('git', ['log', '-1', '--pretty=format:%h %s']);
const changes = status.status === 0 ? status.stdout.trim() : '';
const changedFiles = changes ? changes.split('\n').length : 0;

console.log('Source status:');
console.log(`  Branch: ${branch.stdout.trim() || '(detached)'}`);
console.log(`  Latest commit: ${latest.stdout.trim() || '(none)'}`);
console.log(`  Uncommitted files: ${changedFiles}`);
if (changes) {
  for (const line of changes.split('\n').slice(0, 40)) console.log(`    ${line}`);
  if (changedFiles > 40) console.log(`    … ${changedFiles - 40} more`);
} else {
  console.log('  Working tree is clean.');
}
console.log('');

if (!parsed.values['skip-build']) {
  console.log('Building site...');
  const build = run(npm, ['run', 'build'], { shell: process.platform === 'win32' });
  if (build.status !== 0) {
    console.error('\n✖ Build failed. Fix errors before publishing.\n');
    failed = true;
  } else {
    console.log('\n✔ Build succeeded.');
    if (!existsSync(path.join(root, 'dist'))) {
      console.error('✖ dist/ was not created.');
      failed = true;
    }
  }
}

if (failed) {
  console.error('\nPreflight failed.\n');
  process.exit(1);
}

console.log('\n✔ Preflight passed.');
if (changedFiles > 0) {
  console.log('  Source changes are uncommitted. Commit them first if you want a clean publish record.');
}
console.log('  Next: npm run publish');
console.log('  Then: node .claude/skills/publish-site/scripts/verify-publish.mjs /log/<slug>/\n');
