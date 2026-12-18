#!/usr/bin/env node
/**
 * Captures 1280x720 JPEG preview screenshots of playable Slop Garden projects
 * using headless Chromium (with SwiftShader WebGL support).
 *
 * Modes:
 *   node scripts/capture-preview.mjs --all
 *   node scripts/capture-preview.mjs --dist ./dist --out ./preview.jpg
 *   node scripts/capture-preview.mjs --slug bad-weather --log-slug bad-weather
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.ink': 'text/plain; charset=utf-8',
};

function parseArgs(argv) {
  const args = { all: false, waitMs: 2500 };
  for (let i = 2; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--all') args.all = true;
    else if (flag === '--slug') args.slug = argv[++i];
    else if (flag === '--log-slug') args.logSlug = argv[++i];
    else if (flag === '--dist') args.dist = argv[++i];
    else if (flag === '--out') args.out = argv[++i];
    else if (flag === '--wait') args.waitMs = Number(argv[++i]) || 2500;
  }
  return args;
}

async function loadPlaywright() {
  const require = createRequire(import.meta.url);
  const candidates = [
    process.env.PW_MODULE_PATH,
    'playwright-core',
    'playwright',
    path.resolve(process.cwd(), 'node_modules/playwright-core'),
    '/tmp/pw-tool/node_modules/playwright-core',
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      const mod = require(candidate);
      if (mod?.chromium) return mod.chromium;
    } catch {
      // Try next candidate
    }
  }
  throw new Error(
    'Could not load playwright-core. Install it or set PW_MODULE_PATH.'
  );
}

function findFallbackExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  if (process.platform === 'win32') {
    const winPaths = [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    ];
    for (const p of winPaths) {
      if (fs.existsSync(p)) return p;
    }
  }
  return undefined;
}

function startStaticServer(rootDir) {
  const absRoot = path.resolve(rootDir);
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let rel = decodeURIComponent(urlPath).replace(/^\/+/, '');
      let filePath = path.join(absRoot, rel);

      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      } else if (!fs.existsSync(filePath) && !path.extname(filePath)) {
        const htmlCandidate = `${filePath}.html`;
        const indexCandidate = path.join(filePath, 'index.html');
        if (fs.existsSync(htmlCandidate)) filePath = htmlCandidate;
        else if (fs.existsSync(indexCandidate)) filePath = indexCandidate;
      }

      if (!filePath.startsWith(absRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function discoverTargets() {
  const projectsPath = path.resolve('projects.json');
  const pagesDir = path.resolve('src/pages');
  const logDir = path.resolve('src/content/log');

  const logSlugBySlug = new Map();
  if (fs.existsSync(projectsPath)) {
    const reg = JSON.parse(fs.readFileSync(projectsPath, 'utf8'));
    for (const p of reg.projects ?? []) {
      logSlugBySlug.set(p.slug, p.log_slug || p.slug);
    }
  }

  const targets = [];
  for (const entry of fs.readdirSync(pagesDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.astro')) continue;
    const slug = entry.name.replace(/\.astro$/, '');
    if (slug === 'index' || slug === 'about') continue;

    const logSlug = logSlugBySlug.get(slug) || slug;
    if (!fs.existsSync(path.join(logDir, logSlug, 'index.md'))) continue;

    targets.push({
      slug,
      logSlug,
      route: `/${slug}/`,
      outPath: path.resolve('public/previews', `${logSlug}.jpg`),
    });
  }
  return targets;
}

async function capturePage(browser, url, outPath, waitMs) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  try {
    const res = await page.goto(url, { waitUntil: 'load', timeout: 25000 });
    if (!res || res.status() >= 400) {
      console.warn(`Skipping ${url}: HTTP ${res ? res.status() : 'no response'}`);
      return false;
    }

    await page.waitForTimeout(waitMs);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    await page.screenshot({ path: outPath, type: 'jpeg', quality: 82 });
    console.log(`Captured ${path.relative(process.cwd(), outPath)} from ${url}`);
    return true;
  } finally {
    await context.close();
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const chromium = await loadPlaywright();

  const launchOpts = {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
  };

  let browser;
  try {
    browser = await chromium.launch(launchOpts);
  } catch (err) {
    const fallback = findFallbackExecutable();
    if (!fallback) throw err;
    browser = await chromium.launch({ ...launchOpts, executablePath: fallback });
  }

  try {
    if (args.dist) {
      const outPath = path.resolve(args.out || 'preview.jpg');
      const { server, port } = await startStaticServer(args.dist);
      try {
        await capturePage(browser, `http://127.0.0.1:${port}/`, outPath, args.waitMs);
      } finally {
        server.close();
      }
      return;
    }

    const siteDist = path.resolve('dist');
    if (!fs.existsSync(siteDist)) {
      throw new Error('Built site dist/ not found. Run `npm run build` first.');
    }

    const targets = args.all
      ? discoverTargets()
      : args.slug
        ? [
            {
              slug: args.slug,
              logSlug: args.logSlug || args.slug,
              route: `/${args.slug}/`,
              outPath: path.resolve(args.out || `public/previews/${args.logSlug || args.slug}.jpg`),
            },
          ]
        : [];

    if (targets.length === 0) {
      throw new Error('Specify --all, --dist <dir>, or --slug <slug>.');
    }

    const { server, port } = await startStaticServer(siteDist);
    try {
      for (const t of targets) {
        await capturePage(browser, `http://127.0.0.1:${port}${t.route}`, t.outPath, args.waitMs);
      }
    } finally {
      server.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
