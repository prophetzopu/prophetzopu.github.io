/**
 * Drafts or refreshes a Slop Garden log entry using the Gemini API,
 * following the exact frontmatter schema and voice rules from .claude/skills/log-entry/.
 */
import fs from 'node:fs';
import path from 'node:path';

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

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
  const apiKey = process.env.GEMINI_API_KEY;
  const today = new Date().toISOString().slice(0, 10);
  const logSlug = manifest.log_slug || manifest.slug;
  const title = manifest.title || manifest.slug;

  let originalDate = today;
  if (isUpdate && fs.existsSync(logPath)) {
    originalDate = archiveExistingEntry(logDir, logPath, logSlug);
  }

  if (!apiKey) {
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

  const prompt = `You are writing a blog post for "Slop Garden" (an Astro static site).
Output ONLY the complete Markdown file including YAML frontmatter (no surrounding code fences).

Strict rules (from .claude/skills/log-entry/SKILL.md):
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

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API request failed (${res.status}): ${await res.text()}`);
  }

  const data = await res.json();
  let markdown = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  // Strip accidental markdown code fences if the model wrapped the output
  markdown = markdown.replace(/^```(?:markdown|md)?\n/i, '').replace(/\n```$/, '').trim();

  if (!markdown.startsWith('---')) {
    throw new Error('Gemini API response did not start with YAML frontmatter.');
  }

  fs.mkdirSync(logDir, { recursive: true });
  fs.writeFileSync(logPath, `${markdown}\n`, 'utf8');
}
