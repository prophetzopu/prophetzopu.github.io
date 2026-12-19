#!/usr/bin/env node
/**
 * Syncs a packaged private-project release (dist.tar.gz + release-manifest.json)
 * into the Astro site repo while guarding non-project files in public/.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { draftLogEntry } from './draft-log-entry.mjs';

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--manifest') args.manifest = argv[++i];
    else if (argv[i] === '--archive') args.archive = argv[++i];
    else if (argv[i] === '--preview') args.preview = argv[++i];
  }
  if (!args.manifest || !args.archive) {
    throw new Error('Usage: node scripts/sync-project-release.mjs --manifest <path> --archive <path>');
  }
  return args;
}

function assertSafeSitePath(sitePath, slug) {
  const normalized = sitePath.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  const expected = `public/${slug}`;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
    throw new Error(`Unsafe project slug: "${slug}"`);
  }
  if (normalized !== expected) {
    throw new Error(`Refusing to modify "${sitePath}". Expected "${expected}" to guard non-project files in public/.`);
  }
  return normalized;
}

function copyDirRecursive(src, dest, { excludeIndexHtml = false } = {}) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (excludeIndexHtml && entry.isFile() && entry.name.toLowerCase() === 'index.html') {
      continue;
    }
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath, { excludeIndexHtml: false });
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Converts a built dist/index.html into a standalone Astro page (src/pages/<slug>.astro):
 * - Prepends Astro frontmatter
 * - Rewrites asset src/href paths to root-absolute /<slug>/...
 * - Adds is:global to plain <style> blocks to prevent Astro scoping bugs on runtime DOM
 */
function convertIndexHtmlToAstro(html, slug) {
  let out = html;

  // Rewrite src="..." and href="..." for local assets (skip http/https/data/#/mailto/already-prefixed)
  out = out.replace(
    /\b(src|href)=["']((?!https?:\/\/|data:|mailto:|#|\/\/)[^"']+)["']/gi,
    (match, attr, url) => {
      const cleaned = url.replace(/^\.\//, '').replace(/^\/+/, '');
      if (cleaned.startsWith(`${slug}/`)) {
        return `${attr}="/${cleaned}"`;
      }
      return `${attr}="/${slug}/${cleaned}"`;
    }
  );

  // Ensure external <script src=...> tags have is:inline so Astro does not try to bundle public/ assets
  out = out.replace(/<script(?![^>]*\bis:inline\b)([^>]*\bsrc=[^>]*)>/gi, '<script is:inline$1>');

  // Ensure inline <style> blocks have is:global so runtime-injected UI stays styled
  out = out.replace(/<style(?![^>]*\bis:(?:global|inline)\b)([^>]*)>/gi, '<style is:global$1>');

  return `---\n---\n\n${out.trimStart()}`;
}

function updateProjectsRegistry(manifest, safeSitePath, astroPagePath) {
  const registryPath = path.resolve('projects.json');
  let registry = { version: 1, site_repo: 'prophetzopu/prophetzopu.github.io', projects: [] };
  if (fs.existsSync(registryPath)) {
    registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  }

  const idx = registry.projects.findIndex((p) => p.slug === manifest.slug);
  const record = {
    slug: manifest.slug,
    log_slug: manifest.log_slug || manifest.slug,
    title: manifest.title || manifest.slug,
    repo: manifest.repo,
    site_path: safeSitePath,
    astro_page: astroPagePath,
    build_command: manifest.build_command || (idx >= 0 ? registry.projects[idx].build_command : 'npm run build'),
    dist_dir: manifest.dist_dir || (idx >= 0 ? registry.projects[idx].dist_dir : 'dist'),
    last_release_tag: manifest.tag,
    last_release_sha: manifest.sha,
    last_synced_at: new Date().toISOString(),
  };

  if (idx >= 0) {
    registry.projects[idx] = { ...registry.projects[idx], ...record };
  } else {
    registry.projects.push(record);
    console.log(`Auto-registered new project "${manifest.slug}" in projects.json`);
  }

  fs.writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');
}

function deterministicUpdateLogEntry(logPath, manifest) {
  const today = new Date().toISOString().slice(0, 10);
  let content = fs.readFileSync(logPath, 'utf8');

  // Bump or insert `updated: YYYY-MM-DD` in YAML frontmatter
  if (/^updated:\s*.+$/m.test(content)) {
    content = content.replace(/^updated:\s*.+$/m, `updated: ${today}`);
  } else {
    content = content.replace(/^(date:\s*.+)$/m, `$1\nupdated: ${today}`);
  }

  const shortSha = manifest.sha ? String(manifest.sha).slice(0, 7) : '';
  const isRolling = manifest.tag === 'site-latest' && Boolean(shortSha);
  const releaseKey = isRolling ? `${manifest.tag}@${shortSha}` : manifest.tag;
  const heading = isRolling
    ? `### ${manifest.tag} (${shortSha}, ${today})`
    : `### ${manifest.tag} (${today})`;

  const commitLines = (manifest.commits || []).slice(0, 8).map((c) => `- ${c}`).join('\n');
  const noteBlock = [
    `<!-- release-note:${releaseKey} -->`,
    heading,
    commitLines || '- Updated build artifacts.',
  ].join('\n');

  if (!content.includes(`<!-- release-note:${releaseKey} -->`)) {
    const detailsOpenRe = /(<details(?:\s+class="changelog")?>\s*<summary>Changelog<\/summary>)/i;
    const legacyHeadingRe = /^##\s+Changelog\s*\n([\s\S]*)$/m;

    if (detailsOpenRe.test(content)) {
      content = content.replace(detailsOpenRe, `$1\n\n${noteBlock}\n`);
    } else if (legacyHeadingRe.test(content)) {
      content = content.replace(legacyHeadingRe, (_, existingBody) => {
        const trimmedExisting = existingBody.trim();
        const combined = trimmedExisting ? `${noteBlock}\n\n${trimmedExisting}` : noteBlock;
        return `<details class="changelog">\n<summary>Changelog</summary>\n\n${combined}\n\n</details>\n`;
      });
    } else {
      content = `${content.trimEnd()}\n\n<details class="changelog">\n<summary>Changelog</summary>\n\n${noteBlock}\n\n</details>\n`;
    }
  }

  fs.writeFileSync(logPath, content, 'utf8');
}

async function main() {
  const { manifest: manifestPath, archive: archivePath, preview: previewPath } = parseArgs(process.argv);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const slug = manifest.slug;
  const logSlug = manifest.log_slug || slug;
  const safeSitePath = assertSafeSitePath(manifest.site_path || `public/${slug}`, slug);
  const astroPagePath = `src/pages/${slug}.astro`;

  // 1. Unpack dist.tar.gz to a temporary directory
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `sync-${slug}-`));
  try {
    execFileSync('tar', ['-xzf', archivePath, '-C', tmpDir], { stdio: 'inherit' });

    // 2. Cleanly replace ONLY public/<slug>/ (never touching other files in public/)
    const targetPublicDir = path.resolve(safeSitePath);
    fs.rmSync(targetPublicDir, { recursive: true, force: true });
    copyDirRecursive(tmpDir, targetPublicDir, { excludeIndexHtml: true });

    // 3. Convert dist/index.html -> src/pages/<slug>.astro (if present)
    const distIndexHtml = path.join(tmpDir, 'index.html');
    if (fs.existsSync(distIndexHtml)) {
      const html = fs.readFileSync(distIndexHtml, 'utf8');
      const astroPage = convertIndexHtmlToAstro(html, slug);
      fs.mkdirSync(path.dirname(path.resolve(astroPagePath)), { recursive: true });
      fs.writeFileSync(path.resolve(astroPagePath), astroPage, 'utf8');
    }

    // 4. Update projects.json
    updateProjectsRegistry(manifest, safeSitePath, astroPagePath);

    // 4b. Copy captured preview thumbnail if provided (outside public/<slug>/ so it is preserved)
    if (previewPath && fs.existsSync(previewPath)) {
      const targetPreview = path.resolve('public/previews', `${logSlug}.jpg`);
      fs.mkdirSync(path.dirname(targetPreview), { recursive: true });
      fs.copyFileSync(previewPath, targetPreview);
    }

    // 5. Create or update log entry (always draft missing entries; update collapsible changelog on all pushes)
    const logDir = path.resolve('src/content/log', logSlug);
    const logPath = path.join(logDir, 'index.md');
    const logExists = fs.existsSync(logPath);
    const forceMajor =
      process.env.FORCE_MAJOR_UPDATE === 'true' || manifest.major_update === true;

    if (!logExists || forceMajor) {
      await draftLogEntry({ manifest, logDir, logPath, isUpdate: logExists });
    } else {
      deterministicUpdateLogEntry(logPath, manifest);
    }

    console.log(`Synced ${manifest.repo}@${manifest.tag} -> ${safeSitePath} and ${astroPagePath}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
