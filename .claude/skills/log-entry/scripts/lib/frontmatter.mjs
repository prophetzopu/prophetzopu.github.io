// Shared helpers for the log-entry skill scripts.
// Deliberately dependency-free: the site only needs Node and Astro.

import { existsSync } from 'node:fs';
import path from 'node:path';

export const CONTENT_DIR = path.join('src', 'content', 'log');
export const VALID_TYPES = ['game', 'tool', 'reference', 'post'];
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const TAG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function today() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isValidDate(value) {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function titleFromSlug(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

export function normalizeTags(raw) {
  if (!raw) return [];
  return raw
    .split(',')
    .map((tag) => tag.trim().toLowerCase().replace(/\s+/g, '-'))
    .filter(Boolean);
}

export function validateTags(tags) {
  return tags.filter((tag) => !TAG_PATTERN.test(tag));
}

export function validateSlug(slug) {
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(
      `Invalid slug "${slug}". Use lowercase kebab-case, e.g. "my-new-post" (letters, numbers, single hyphens).`,
    );
  }
}

// A plain YAML scalar is preferred to match the existing entries. Quote only
// when the value would be ambiguous or break YAML.
export function yamlScalar(value) {
  const string = String(value);
  if (string === '') return '""';

  const needsQuotes =
    /^[\s?:,\-[\]{}#&*!|>'"%@`]/.test(string) ||
    /[\n\r\t]/.test(string) ||
    /:\s/.test(string) ||
    /\s#/.test(string) ||
    /[\s]$/.test(string) ||
    /^(true|false|null|yes|no|on|off|~)$/i.test(string) ||
    /^-?\d+(?:\.\d+)?$/.test(string) ||
    DATE_PATTERN.test(string);

  return needsQuotes ? JSON.stringify(string) : string;
}

export function splitFrontmatter(text) {
  const normalized = String(text).replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) return null;
  return {
    frontmatter: match[1],
    body: normalized.slice(match[0].length),
    raw: normalized,
  };
}

export function serializeFrontmatter(frontmatter, body) {
  const cleanFrontmatter = String(frontmatter).replace(/^\n+|\n+$/g, '');
  const cleanBody = String(body).replace(/^\n+/, '');
  const header = `---\n${cleanFrontmatter}\n---\n`;
  const output = cleanBody ? `${header}\n${cleanBody}` : header;
  return output.endsWith('\n') ? output : `${output}\n`;
}

function parseScalar(raw) {
  const value = String(raw).trim();
  if (value === '') return '';
  if (value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replace(/''/g, "'");
  }
  return value;
}

export function getField(frontmatter, key) {
  const match = String(frontmatter).match(new RegExp(`^${escapeRegExp(key)}:[ \\t]*(.*)$`, 'm'));
  return match ? parseScalar(match[1]) : undefined;
}

export function getList(frontmatter, key) {
  const lines = String(frontmatter).split('\n');
  const start = lines.findIndex((line) => new RegExp(`^${escapeRegExp(key)}:`).test(line));
  if (start === -1) return [];

  const firstValue = lines[start].replace(new RegExp(`^${escapeRegExp(key)}:[ \\t]*`), '');
  if (firstValue && !firstValue.startsWith('#')) {
    const inner = firstValue.replace(/^\[/, '').replace(/\]$/, '');
    return inner
      .split(',')
      .map((item) => parseScalar(item))
      .filter(Boolean);
  }

  const values = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^\s*-\s+/.test(line)) {
      values.push(parseScalar(line.replace(/^\s*-\s+/, '')));
      continue;
    }
    if (/^\s*$/.test(line)) continue;
    break;
  }
  return values;
}

export function setField(frontmatter, key, value, { after } = {}) {
  const line = `${key}: ${value}`;
  const fieldPattern = new RegExp(`^${escapeRegExp(key)}:.*$`, 'm');
  if (fieldPattern.test(frontmatter)) {
    return String(frontmatter).replace(fieldPattern, line);
  }

  if (after) {
    const afterMatch = String(frontmatter).match(new RegExp(`^${escapeRegExp(after)}:.*$`, 'm'));
    if (afterMatch) {
      const insertAt = afterMatch.index + afterMatch[0].length;
      return `${frontmatter.slice(0, insertAt)}\n${line}${frontmatter.slice(insertAt)}`;
    }
  }

  return `${String(frontmatter).replace(/\n*$/, '')}\n${line}`;
}

export function removeField(frontmatter, key) {
  return String(frontmatter).replace(new RegExp(`^${escapeRegExp(key)}:.*\\n?`, 'm'), '');
}

export function setList(frontmatter, key, values) {
  const lines = String(frontmatter).split('\n');
  const start = lines.findIndex((line) => new RegExp(`^${escapeRegExp(key)}:`).test(line));

  if (start !== -1) {
    let end = start + 1;
    while (end < lines.length && (/^\s*-\s+/.test(lines[end]) || /^\s*$/.test(lines[end]))) {
      end += 1;
    }
    lines.splice(start, end - start);
  }

  if (values.length > 0) {
    lines.push(`${key}:`, ...values.map((value) => `  - ${value}`));
  }

  return lines.join('\n').replace(/\n+$/, '');
}

export function buildFrontmatter({ title, date, summary, type = 'post', topic, tags = [] }) {
  const lines = [
    `title: ${yamlScalar(title)}`,
    `date: ${date}`,
    `summary: ${yamlScalar(summary)}`,
    `type: ${type}`,
  ];

  if (topic) {
    lines.push(`topic: ${yamlScalar(topic)}`);
  }

  if (tags.length > 0) {
    lines.push('tags:', ...tags.map((tag) => `  - ${tag}`));
  }

  return lines.join('\n');
}

export function entryUrl(slug) {
  return `/log/${slug}`;
}

export function logPath(root, slug) {
  return path.join(root, CONTENT_DIR, slug, 'index.md');
}

export function relativePath(root, absolutePath) {
  return path.relative(root, absolutePath) || '.';
}

export function assertInsideContent(root, candidate) {
  const contentRoot = path.resolve(root, CONTENT_DIR);
  const resolved = path.resolve(candidate);
  if (resolved !== contentRoot && !resolved.startsWith(`${contentRoot}${path.sep}`)) {
    throw new Error(`Refusing to write outside ${CONTENT_DIR}: ${resolved}`);
  }
  return resolved;
}

export function fileExists(filePath) {
  return existsSync(filePath);
}
