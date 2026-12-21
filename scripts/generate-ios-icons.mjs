#!/usr/bin/env node
/**
 * Generates iOS Home Screen icons (apple-touch-icon.png, icon-192.png, icon-512.png),
 * companion manifest.webmanifest (or patches existing manifest.json), and injects
 * required <head> tags following the iOS Look-Dev & App Icon Specification:
 *   - Full-bleed square canvas (no pre-rounded corners, no border frame)
 *   - Strictly opaque 24-bit sRGB PNG (color type 2, bit depth 8, NO alpha)
 *   - Central focal mark inside ~65-70% safe zone
 *   - Relative paths (./apple-touch-icon.png, ./manifest.webmanifest) in dist/index.html
 *   - Root-absolute paths (/<slug>/...) when backfilling Astro pages in site repo
 *
 * Usage:
 *   node scripts/generate-ios-icons.mjs --dist ./dist [--slug my-app] [--title "My App"] [--preview ./preview.jpg] [--pw-module /path/to/playwright-core]
 *   node scripts/generate-ios-icons.mjs --backfill-site [--force]
 *   node scripts/generate-ios-icons.mjs --verify path/to/apple-touch-icon.png [--size 180]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const MASTER_SIZE = 1024;
const EXPORT_SPECS = [
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
];

// Curated harmonious dark-surface + high-contrast accent fallback palettes
const PALETTES = [
  { bgTop: '#1E293B', bgBottom: '#0B1120', accent: '#38BDF8', accent2: '#0EA5E9' }, // sky slate
  { bgTop: '#1F2437', bgBottom: '#0D101B', accent: '#F59E0B', accent2: '#D97706' }, // amber indigo
  { bgTop: '#162A26', bgBottom: '#081311', accent: '#34D399', accent2: '#10B981' }, // emerald pine
  { bgTop: '#261D36', bgBottom: '#0F0B19', accent: '#A78BFA', accent2: '#7C3AED' }, // violet dusk
  { bgTop: '#2B1B24', bgBottom: '#120A0F', accent: '#FB7185', accent2: '#E11D48' }, // rose plum
  { bgTop: '#2A1F1B', bgBottom: '#130D0B', accent: '#FB923C', accent2: '#EA580C' }, // coral ember
  { bgTop: '#182635', bgBottom: '#0A111A', accent: '#22D3EE', accent2: '#06B6D4' }, // cyan abyss
  { bgTop: '#23281D', bgBottom: '#0E120B', accent: '#A3E635', accent2: '#65A30D' }, // lime moss
];

// ---------------------------------------------------------------------------
// CLI parsing
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const args = {
    backfillSite: false,
    force: false,
    renderer: 'auto',
    size: null,
  };
  for (let i = 2; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--dist') args.dist = argv[++i];
    else if (flag === '--slug') args.slug = argv[++i];
    else if (flag === '--title') args.title = argv[++i];
    else if (flag === '--preview') args.preview = argv[++i];
    else if (flag === '--pw-module') args.pwModule = argv[++i];
    else if (flag === '--renderer') args.renderer = argv[++i];
    else if (flag === '--backfill-site') args.backfillSite = true;
    else if (flag === '--force') args.force = true;
    else if (flag === '--verify') args.verify = argv[++i];
    else if (flag === '--size') args.size = Number(argv[++i]);
  }
  return args;
}

// ---------------------------------------------------------------------------
// Pure-Node 24-bit sRGB PNG encoder (color type 2, NO alpha) & verifier
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

function encodeRgb24Png(rgb, width, height) {
  const expected = width * height * 3;
  if (rgb.length !== expected) {
    throw new Error(`RGB buffer size mismatch: got ${rgb.length}, expected ${expected}`);
  }
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth 8
  ihdr[9] = 2; // color type 2 = Truecolor RGB (24-bit, NO alpha)
  ihdr[10] = 0; // compression deflate
  ihdr[11] = 0; // filter adaptive
  ihdr[12] = 0; // non-interlaced

  const srgb = Buffer.from([0]); // rendering intent: perceptual

  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const outOff = y * (stride + 1);
    raw[outOff] = 0; // filter type 0 (None)
    const inOff = y * stride;
    raw.set(rgb.subarray(inOff, inOff + stride), outOff + 1);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('sRGB', srgb),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function verifyPngFile(filePath, expectedSize = null) {
  const buf = fs.readFileSync(filePath);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) {
      throw new Error(`${filePath}: invalid PNG signature`);
    }
  }
  let offset = 8;
  let ihdr = null;
  let hasSrgb = false;
  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (type === 'IHDR') {
      ihdr = {
        width: buf.readUInt32BE(dataStart),
        height: buf.readUInt32BE(dataStart + 4),
        bitDepth: buf[dataStart + 8],
        colorType: buf[dataStart + 9],
      };
    } else if (type === 'sRGB') {
      hasSrgb = true;
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }
  if (!ihdr) throw new Error(`${filePath}: missing IHDR`);
  const problems = [];
  if (ihdr.width !== ihdr.height) problems.push(`non-square (${ihdr.width}x${ihdr.height})`);
  if (expectedSize && (ihdr.width !== expectedSize || ihdr.height !== expectedSize)) {
    problems.push(`expected ${expectedSize}x${expectedSize}, got ${ihdr.width}x${ihdr.height}`);
  }
  if (ihdr.bitDepth !== 8) problems.push(`expected bitDepth 8, got ${ihdr.bitDepth}`);
  if (ihdr.colorType !== 2) problems.push(`expected colorType 2 (RGB no alpha), got ${ihdr.colorType}`);
  if (!hasSrgb) problems.push('missing sRGB chunk');
  if (problems.length > 0) {
    throw new Error(`${filePath}: ${problems.join(', ')}`);
  }
  return { width: ihdr.width, height: ihdr.height, colorType: ihdr.colorType, bitDepth: ihdr.bitDepth, hasSrgb };
}

function downsampleRgbArea(srcRgb, srcW, srcH, dstW, dstH) {
  if (srcW === dstW && srcH === dstH) return srcRgb;
  const out = Buffer.alloc(dstW * dstH * 3);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;
  for (let y = 0; y < dstH; y++) {
    const sy0 = y * scaleY;
    const sy1 = (y + 1) * scaleY;
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(srcH, Math.ceil(sy1));
    for (let x = 0; x < dstW; x++) {
      const sx0 = x * scaleX;
      const sx1 = (x + 1) * scaleX;
      const ix0 = Math.floor(sx0);
      const ix1 = Math.min(srcW, Math.ceil(sx1));
      let r = 0;
      let g = 0;
      let b = 0;
      let total = 0;
      for (let sy = iy0; sy < iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        for (let sx = ix0; sx < ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          const w = wx * wy;
          const idx = (sy * srcW + sx) * 3;
          r += srcRgb[idx] * w;
          g += srcRgb[idx + 1] * w;
          b += srcRgb[idx + 2] * w;
          total += w;
        }
      }
      const oIdx = (y * dstW + x) * 3;
      out[oIdx] = Math.max(0, Math.min(255, Math.round(r / total)));
      out[oIdx + 1] = Math.max(0, Math.min(255, Math.round(g / total)));
      out[oIdx + 2] = Math.max(0, Math.min(255, Math.round(b / total)));
    }
  }
  return out;
}

function compositeRgbaToRgb(rgba, bgHex) {
  const [br, bg, bb] = parseHexRgb(bgHex) || [15, 23, 42];
  const count = rgba.length / 4;
  const rgb = Buffer.alloc(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rgba[i * 4 + 3] / 255;
    rgb[i * 3] = Math.round(rgba[i * 4] * a + br * (1 - a));
    rgb[i * 3 + 1] = Math.round(rgba[i * 4 + 1] * a + bg * (1 - a));
    rgb[i * 3 + 2] = Math.round(rgba[i * 4 + 2] * a + bb * (1 - a));
  }
  return rgb;
}

// ---------------------------------------------------------------------------
// Color, title & monogram utilities
// ---------------------------------------------------------------------------
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function normalizeHex(input) {
  if (!input || typeof input !== 'string') return null;
  const s = input.trim();
  const m3 = s.match(/^#([0-9a-f]{3})$/i);
  if (m3) {
    const [r, g, b] = m3[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const m6 = s.match(/^#([0-9a-f]{6})$/i);
  if (m6) return `#${m6[1]}`.toUpperCase();
  return null;
}

function parseHexRgb(hex) {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  return [
    parseInt(norm.slice(1, 3), 16),
    parseInt(norm.slice(3, 5), 16),
    parseInt(norm.slice(5, 7), 16),
  ];
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h * 360, s, l];
}

function hslToRgb(h, s, l) {
  const hn = (((h % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hn) * 255),
    Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  ];
}

function relativeLuminance(r, g, b) {
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(rgbA, rgbB) {
  const l1 = relativeLuminance(...rgbA);
  const l2 = relativeLuminance(...rgbB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/gi, '&')
    .replace(/&mdash;/gi, '\u2014')
    .replace(/&ndash;/gi, '\u2013')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&apos;/gi, "'")
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));
}

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(str) {
  return escapeHtmlAttr(str).replace(/'/g, '&apos;');
}

function deriveAppMeta(rawTitle, slug) {
  const decoded = decodeHtmlEntities(rawTitle || '').replace(/\s+/g, ' ').trim();
  const baseFromSlug = (slug || 'App')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  let cleanTitle = decoded || baseFromSlug;
  // Strip subtitles after em-dash, en-dash, double slash, pipe, or parenthetical
  const split = cleanTitle.split(/\s*(?:\u2014|\u2013|\/\/|\||\s-\s|\()\s*/)[0].trim();
  if (split.length >= 2) cleanTitle = split;

  let shortName = cleanTitle;
  // If colon subtitle exists (e.g. "BIZCORP: ROULAYOFF"), keep concise part for Home Screen label
  if (shortName.length > 14 && shortName.includes(':')) {
    const [before, after] = shortName.split(':').map((s) => s.trim());
    if (slug && slug.includes('afterhours') && after) {
      shortName = after.length <= 14 ? after : before;
    } else if (before.length >= 3) {
      shortName = before;
    }
  }
  // Friendly title casing for ALL-CAPS labels
  if (shortName === shortName.toUpperCase() && /[A-Z]{4,}/.test(shortName)) {
    shortName = shortName
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  // Remove "Project " prefix for concise label
  shortName = shortName.replace(/^Project\s+/i, '').trim();
  if (shortName.length > 18) {
    shortName = shortName.split(/\s+/).slice(0, 2).join(' ').slice(0, 18).trim();
  }

  // Monogram: 1-2 bold alphanumeric chars from meaningful title words
  const STOP_WORDS = new Set(['the', 'a', 'an', 'of', 'to', 'and', 'in', 'for', 'on', 'project']);
  const words = cleanTitle
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9\s:]/g, ' ')
    .split(/[\s:]+/)
    .map((w) => w.trim())
    .filter(Boolean);
  const meaningful = words.filter((w) => !STOP_WORDS.has(w.toLowerCase()));
  const chosen = meaningful.length > 0 ? meaningful : words;

  let monogram = '';
  if (chosen.length >= 2) {
    // Handle e.g. "Flyborg 3D" -> "F3", "Robot Butcher: Afterhours" -> "RA"
    if (slug && slug.includes('afterhours')) {
      monogram = 'RA';
    } else {
      monogram = (chosen[0][0] + chosen[1][0]).toUpperCase();
    }
  } else if (chosen.length === 1) {
    const w = chosen[0];
    monogram = w.length >= 2 ? w.slice(0, 2).toUpperCase() : w.toUpperCase();
  } else {
    monogram = (slug || 'AP').replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || 'AP';
  }

  return {
    name: cleanTitle,
    shortName: shortName || baseFromSlug,
    monogram,
  };
}

function buildPaletteFromHints({ slug, themeColor, manifestBg, previewRgbSamples }) {
  const basePalette = PALETTES[hashString(slug || 'app') % PALETTES.length];
  let accentHex = basePalette.accent;
  let accent2Hex = basePalette.accent2;
  let bgBaseHex = normalizeHex(manifestBg) || normalizeHex(themeColor) || null;

  if (previewRgbSamples && previewRgbSamples.length > 0) {
    // Find dominant saturated hue bucket from preview image pixels
    const buckets = new Array(24).fill(null).map(() => ({ weight: 0, r: 0, g: 0, b: 0, sSum: 0 }));
    let darkR = 0;
    let darkG = 0;
    let darkB = 0;
    let darkCount = 0;

    for (let i = 0; i < previewRgbSamples.length; i += 3) {
      const r = previewRgbSamples[i];
      const g = previewRgbSamples[i + 1];
      const b = previewRgbSamples[i + 2];
      const [h, s, l] = rgbToHsl(r, g, b);
      if (l < 0.28) {
        darkR += r;
        darkG += g;
        darkB += b;
        darkCount++;
      }
      if (s > 0.28 && l > 0.2 && l < 0.85) {
        const bIdx = Math.floor(h / 15) % 24;
        const w = s * (1 - Math.abs(l - 0.55) * 1.1);
        buckets[bIdx].weight += w;
        buckets[bIdx].r += r * w;
        buckets[bIdx].g += g * w;
        buckets[bIdx].b += b * w;
        buckets[bIdx].sSum += s * w;
      }
    }

    let best = null;
    for (const b of buckets) {
      if (b.weight > 0 && (!best || b.weight > best.weight)) best = b;
    }

    if (best && best.weight > 8) {
      const avgR = best.r / best.weight;
      const avgG = best.g / best.weight;
      const avgB = best.b / best.weight;
      const [h, s] = rgbToHsl(avgR, avgG, avgB);
      const crispS = Math.max(0.62, Math.min(0.88, s * 1.15));
      const [a1r, a1g, a1b] = hslToRgb(h, crispS, 0.62);
      const [a2r, a2g, a2b] = hslToRgb(h + 12, crispS, 0.46);
      accentHex = rgbToHex(a1r, a1g, a1b);
      accent2Hex = rgbToHex(a2r, a2g, a2b);

      if (!bgBaseHex) {
        if (darkCount > previewRgbSamples.length / 18) {
          const avgBg = [darkR / darkCount, darkG / darkCount, darkB / darkCount];
          const [bh, bs] = rgbToHsl(...avgBg);
          const [dr, dg, db] = hslToRgb(bh || h, Math.min(0.36, Math.max(0.18, bs)), 0.11);
          bgBaseHex = rgbToHex(dr, dg, db);
        } else {
          const [dr, dg, db] = hslToRgb(h, 0.34, 0.12);
          bgBaseHex = rgbToHex(dr, dg, db);
        }
      }
    }
  }

  const baseRgb = parseHexRgb(bgBaseHex) || parseHexRgb(basePalette.bgBottom);
  const bgLum = relativeLuminance(...baseRgb);
  // Ensure background is rich and dark enough for strong figure-ground contrast
  const safeBase = bgLum > 0.32 ? mixRgb(baseRgb, [15, 23, 42], 0.72) : baseRgb;
  const bgTopRgb = mixRgb(safeBase, [255, 255, 255], 0.09);
  const bgBottomRgb = mixRgb(safeBase, [0, 0, 0], 0.35);

  const accentRgb = parseHexRgb(accentHex);
  const glyphRgb = contrastRatio([248, 250, 252], safeBase) >= 4.5 ? [248, 250, 252] : [15, 23, 42];
  const badgeGlyphRgb =
    contrastRatio([15, 23, 42], accentRgb) >= contrastRatio([248, 250, 252], accentRgb)
      ? [15, 23, 42]
      : [248, 250, 252];

  return {
    bgTop: rgbToHex(...bgTopRgb),
    bgBottom: rgbToHex(...bgBottomRgb),
    bgFlat: rgbToHex(...safeBase),
    accent: accentHex,
    accent2: accent2Hex,
    glyph: rgbToHex(...glyphRgb),
    badgeGlyph: rgbToHex(...badgeGlyphRgb),
  };
}

// ---------------------------------------------------------------------------
// Procedural Look-Dev Icon SVG (1024x1024, full-bleed opaque, 65-70% safe zone)
// ---------------------------------------------------------------------------
function buildProceduralIconSvg({ monogram, palette, slug }) {
  const variant = hashString(slug || monogram) % 3;
  const safeMono = escapeXml(monogram);
  const fontSize = monogram.length === 1 ? 370 : 300;
  const letterSpacing = monogram.length === 1 ? 0 : -10;

  let emblemMarkup = '';
  if (variant === 0) {
    // Bold luminous circle emblem with subtle top-down depth (center 64% safe zone)
    emblemMarkup = `
      <circle cx="512" cy="512" r="326" fill="url(#accentGrad)" />
      <circle cx="512" cy="512" r="326" fill="url(#sheenGrad)" opacity="0.34" />
      <text x="512" y="516" text-anchor="middle" dominant-baseline="central"
        font-family="system-ui, -apple-system, 'Inter', 'DejaVu Sans', Arial, sans-serif"
        font-size="${fontSize}" font-weight="800" letter-spacing="${letterSpacing}"
        fill="${palette.badgeGlyph}" filter="url(#softInnerShadow)">${safeMono}</text>`;
  } else if (variant === 1) {
    // Crisp soft-corner inner badge (NOT outer canvas!) floating on full-bleed field
    emblemMarkup = `
      <rect x="186" y="186" width="652" height="652" rx="188" fill="url(#accentGrad)" />
      <rect x="186" y="186" width="652" height="652" rx="188" fill="url(#sheenGrad)" opacity="0.30" />
      <text x="512" y="516" text-anchor="middle" dominant-baseline="central"
        font-family="system-ui, -apple-system, 'Inter', 'DejaVu Sans', Arial, sans-serif"
        font-size="${fontSize}" font-weight="800" letter-spacing="${letterSpacing}"
        fill="${palette.badgeGlyph}" filter="url(#softInnerShadow)">${safeMono}</text>`;
  } else {
    // Bold tonal ring + crisp bright monogram directly on dark surface (great for Tinted mode)
    emblemMarkup = `
      <circle cx="512" cy="512" r="326" fill="url(#accentGrad)" opacity="0.22" />
      <circle cx="512" cy="512" r="300" fill="none" stroke="url(#accentGrad)" stroke-width="54" />
      <text x="512" y="516" text-anchor="middle" dominant-baseline="central"
        font-family="system-ui, -apple-system, 'Inter', 'DejaVu Sans', Arial, sans-serif"
        font-size="${fontSize}" font-weight="800" letter-spacing="${letterSpacing}"
        fill="${palette.glyph}" filter="url(#softInnerShadow)">${safeMono}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${MASTER_SIZE}" height="${MASTER_SIZE}" viewBox="0 0 ${MASTER_SIZE} ${MASTER_SIZE}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.bgTop}" />
      <stop offset="100%" stop-color="${palette.bgBottom}" />
    </linearGradient>
    <radialGradient id="glowGrad" cx="50%" cy="32%" r="68%">
      <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.34" />
      <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="accentGrad" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="${palette.accent}" />
      <stop offset="100%" stop-color="${palette.accent2}" />
    </linearGradient>
    <linearGradient id="sheenGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.65" />
      <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0" />
    </linearGradient>
    <filter id="softInnerShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000000" flood-opacity="0.22" />
    </filter>
  </defs>
  <rect width="${MASTER_SIZE}" height="${MASTER_SIZE}" fill="url(#bgGrad)" />
  <rect width="${MASTER_SIZE}" height="${MASTER_SIZE}" fill="url(#glowGrad)" />
  ${emblemMarkup}
</svg>`;
}

// ---------------------------------------------------------------------------
// Custom icon discovery (respect author-supplied icons over procedural ones)
// ---------------------------------------------------------------------------
function isGenericTemplateSvg(svgText) {
  // Skip default Vite purple bolt and default Astro flame logos
  if (svgText.includes('M25.946 44.938') || svgText.includes('#863bff')) return true;
  if (svgText.includes('M50.4 78.5a75.1')) return true;
  return false;
}

function decodeSvgDataUri(href) {
  const m = href.match(/^data:image\/svg\+xml(?:;charset=[^;,]+)?(;base64)?,([\s\S]+)$/i);
  if (!m) return null;
  const isBase64 = Boolean(m[1]);
  const payload = m[2];
  try {
    return isBase64
      ? Buffer.from(payload, 'base64').toString('utf8')
      : decodeURIComponent(payload);
  } catch {
    return null;
  }
}

function sanitizeCustomSvgForSquare(svgText) {
  // Remove rx/ry on outer full-bleed background <rect> so corners are never pre-rounded
  let out = svgText.replace(
    /<rect\b([^>]*?)\bwidth=["'](?:64|100|100%|128|180|192|256|512|1024)["']([^>]*?)\bheight=["'](?:64|100|100%|128|180|192|256|512|1024)["']([^>]*?)>/i,
    (match) => match.replace(/\s+\br[xy]=["'][^"']*["']/gi, '')
  );
  // Extract first fill hex as opaque canvas flatten color
  const bgMatch = out.match(/<rect\b[^>]*\bfill=["']([^"']+)["']/i);
  const bgColor = bgMatch ? normalizeHex(bgMatch[1]) : null;
  return { svg: out, bgColor };
}

function findCustomSource(dir, html, slug, searchDirs = []) {
  const dirs = [dir, ...searchDirs].filter(Boolean);
  const uniqueDirs = [...new Set(dirs.map((d) => path.resolve(d)))];

  // 1. Slug-specific override (supports monorepos like robot-butcher + robot-butcher-afterhours)
  if (slug && slug !== 'slop-garden') {
    for (const base of uniqueDirs) {
      for (const ext of ['png', 'svg']) {
        const p = path.join(base, `icon-${slug}.${ext}`);
        if (fs.existsSync(p) && fs.statSync(p).isFile()) {
          if (ext === 'png') return { kind: 'raster', filePath: p };
          const svg = fs.readFileSync(p, 'utf8');
          if (!isGenericTemplateSvg(svg)) return { kind: 'svg', ...sanitizeCustomSvgForSquare(svg) };
        }
      }
    }
  }

  // 2. Standard custom icon files (skip apple-touch-icon.png so generated output is never treated as input)
  const rasterCandidates = ['app-icon.png', 'icon.png', 'apple-touch-icon-precomposed.png'];
  const svgCandidates = ['app-icon.svg', 'icon.svg'];
  for (const base of uniqueDirs) {
    for (const name of rasterCandidates) {
      const p = path.join(base, name);
      if (fs.existsSync(p) && fs.statSync(p).isFile()) {
        return { kind: 'raster', filePath: p };
      }
    }
    for (const name of svgCandidates) {
      const p = path.join(base, name);
      if (fs.existsSync(p) && fs.statSync(p).isFile()) {
        const svg = fs.readFileSync(p, 'utf8');
        if (!isGenericTemplateSvg(svg)) {
          return { kind: 'svg', ...sanitizeCustomSvgForSquare(svg) };
        }
      }
    }
  }

  // Inline SVG data URI icon in <head> (e.g. morphoria, flyborg)
  if (html && slug !== 'slop-garden') {
    const mRelFirst = html.match(/<link[^>]+rel=(["'])(?:shortcut )?icon\1[^>]+href=(["'])(data:image\/svg\+xml(?:(?!\2)[\s\S])+)\2/i);
    const mHrefFirst = !mRelFirst
      ? html.match(/<link[^>]+href=(["'])(data:image\/svg\+xml(?:(?!\1)[\s\S])+)\1[^>]+rel=(["'])(?:shortcut )?icon\3/i)
      : null;
    const rawUri = mRelFirst ? mRelFirst[3] : mHrefFirst ? mHrefFirst[2] : null;
    if (rawUri) {
      const decoded = decodeSvgDataUri(rawUri);
      if (decoded && !isGenericTemplateSvg(decoded)) {
        return { kind: 'svg', ...sanitizeCustomSvgForSquare(decoded) };
      }
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Renderer backends: Playwright Chromium or ImageMagick 7
// ---------------------------------------------------------------------------
function tryLoadPlaywright(explicitPath) {
  const require = createRequire(import.meta.url);
  const candidates = [
    explicitPath,
    process.env.PW_MODULE_PATH,
    'playwright-core',
    'playwright',
    '/tmp/pw-tool/node_modules/playwright-core',
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      const mod = require(c);
      if (mod?.chromium) return mod.chromium;
    } catch {
      // try next
    }
  }
  return null;
}

function hasMagick() {
  try {
    execFileSync('magick', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function samplePreviewWithMagick(previewPath) {
  if (!previewPath || !fs.existsSync(previewPath)) return null;
  try {
    return execFileSync('magick', [previewPath, '-resize', '48x27!', '-depth', '8', 'rgb:-'], {
      maxBuffer: 1024 * 1024,
    });
  } catch {
    return null;
  }
}

function findChromeExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    'google-chrome',
    'chromium',
    'chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const bin of candidates) {
    try {
      execFileSync(bin, ['--version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next
    }
  }
  return null;
}

function renderMasterWithChrome(chromeBin, { svg, rasterPath, bgHex }) {
  const flatten = normalizeHex(bgHex) || '#0F172A';
  if (rasterPath) {
    return execFileSync(
      'magick',
      [
        rasterPath,
        '-background',
        flatten,
        '-alpha',
        'remove',
        '-alpha',
        'off',
        '-resize',
        `${MASTER_SIZE}x${MASTER_SIZE}^`,
        '-gravity',
        'center',
        '-extent',
        `${MASTER_SIZE}x${MASTER_SIZE}`,
        '-colorspace',
        'sRGB',
        '-depth',
        '8',
        'rgb:-',
      ],
      { maxBuffer: MASTER_SIZE * MASTER_SIZE * 4 }
    );
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ios-icon-'));
  try {
    const htmlPath = path.join(tmpDir, 'icon.html');
    const outPng = path.join(tmpDir, 'icon.png');
    const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
    const doc = `<!doctype html><html><head><meta charset="UTF-8"><style>*{margin:0;padding:0}html,body{width:${MASTER_SIZE}px;height:${MASTER_SIZE}px;overflow:hidden;background:${flatten}}img{display:block;width:${MASTER_SIZE}px;height:${MASTER_SIZE}px;object-fit:cover}</style></head><body><img src="${dataUrl}" alt=""></body></html>`;
    fs.writeFileSync(htmlPath, doc, 'utf8');
    execFileSync(
      chromeBin,
      [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        `--window-size=${MASTER_SIZE},${MASTER_SIZE}`,
        `--screenshot=${outPng}`,
        `file://${htmlPath}`,
      ],
      { stdio: 'ignore' }
    );
    return execFileSync(
      'magick',
      [
        outPng,
        '-background',
        flatten,
        '-alpha',
        'remove',
        '-alpha',
        'off',
        '-crop',
        `${MASTER_SIZE}x${MASTER_SIZE}+0+0`,
        '+repage',
        '-colorspace',
        'sRGB',
        '-depth',
        '8',
        'rgb:-',
      ],
      { maxBuffer: MASTER_SIZE * MASTER_SIZE * 4 }
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function samplePreviewWithPlaywright(browser, previewPath) {
  if (!previewPath || !fs.existsSync(previewPath)) return null;
  const b64 = fs.readFileSync(previewPath).toString('base64');
  const ext = path.extname(previewPath).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    const arr = await page.evaluate(
      async ({ dataUrl }) => {
        const img = new Image();
        img.src = dataUrl;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = 48;
        c.height = 27;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 48, 27);
        const d = ctx.getImageData(0, 0, 48, 27).data;
        const rgb = new Uint8Array(48 * 27 * 3);
        for (let i = 0; i < 48 * 27; i++) {
          rgb[i * 3] = d[i * 4];
          rgb[i * 3 + 1] = d[i * 4 + 1];
          rgb[i * 3 + 2] = d[i * 4 + 2];
        }
        return Array.from(rgb);
      },
      { dataUrl: `data:${ext};base64,${b64}` }
    );
    return Buffer.from(arr);
  } catch {
    return null;
  } finally {
    await context.close();
  }
}

async function renderMasterWithPlaywright(browser, { svg, rasterPath, bgHex }) {
  const flatten = normalizeHex(bgHex) || '#0F172A';
  const dataUrl = rasterPath
    ? `data:image/png;base64,${fs.readFileSync(rasterPath).toString('base64')}`
    : `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;

  const context = await browser.newContext({ viewport: { width: MASTER_SIZE, height: MASTER_SIZE } });
  const page = await context.newPage();
  try {
    const b64Rgb = await page.evaluate(
      async ({ src, bg, size }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);
        // Cover fit preserving aspect ratio
        const iw = img.naturalWidth || size;
        const ih = img.naturalHeight || size;
        const scale = Math.max(size / iw, size / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
        const rgba = ctx.getImageData(0, 0, size, size).data;
        const rgb = new Uint8Array(size * size * 3);
        for (let i = 0; i < size * size; i++) {
          const a = rgba[i * 4 + 3] / 255;
          rgb[i * 3] = Math.round(rgba[i * 4] * a + parseInt(bg.slice(1, 3), 16) * (1 - a));
          rgb[i * 3 + 1] = Math.round(rgba[i * 4 + 1] * a + parseInt(bg.slice(3, 5), 16) * (1 - a));
          rgb[i * 3 + 2] = Math.round(rgba[i * 4 + 2] * a + parseInt(bg.slice(5, 7), 16) * (1 - a));
        }
        // Encode binary in chunks to base64
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < rgb.length; i += chunk) {
          bin += String.fromCharCode.apply(null, rgb.subarray(i, i + chunk));
        }
        return btoa(bin);
      },
      { src: dataUrl, bg: flatten, size: MASTER_SIZE }
    );
    return Buffer.from(b64Rgb, 'base64');
  } finally {
    await context.close();
  }
}

// ---------------------------------------------------------------------------
// Manifest & HTML <head> wiring (idempotent)
// ---------------------------------------------------------------------------
function readExistingManifest(dir, html, slug) {
  let manifestFile = null;
  const linkMatch = html?.match(/<link[^>]+rel=["']manifest["'][^>]+href=["']([^"']+)["']/i)
    || html?.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']manifest["']/i);
  if (linkMatch) {
    let href = linkMatch[1].trim().replace(/^\.\//, '');
    if (slug && href.startsWith(`/${slug}/`)) href = href.slice(slug.length + 2);
    else href = href.replace(/^\/+/, '');
    if (!href.includes('..')) {
      const candidate = path.join(dir, href);
      if (fs.existsSync(candidate)) manifestFile = href;
    }
  }
  if (!manifestFile) {
    for (const name of ['manifest.webmanifest', 'manifest.json']) {
      if (fs.existsSync(path.join(dir, name))) {
        manifestFile = name;
        break;
      }
    }
  }
  if (!manifestFile) return { manifestFile: null, data: null };
  try {
    const data = JSON.parse(fs.readFileSync(path.join(dir, manifestFile), 'utf8'));
    return { manifestFile, data };
  } catch {
    return { manifestFile, data: null };
  }
}

function writeManifest({ dir, existingManifest, meta, palette }) {
  const filename = existingManifest.manifestFile || 'manifest.webmanifest';
  const base = existingManifest.data && typeof existingManifest.data === 'object'
    ? { ...existingManifest.data }
    : {};

  base.name = base.name || meta.name;
  base.short_name = base.short_name || meta.shortName;
  base.start_url = base.start_url || './';
  base.display = base.display || 'standalone';
  base.background_color = base.background_color || palette.bgFlat;
  base.theme_color = base.theme_color || palette.bgFlat;
  base.icons = [
    { src: './icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: './icon-512.png', sizes: '512x512', type: 'image/png' },
  ];

  fs.writeFileSync(path.join(dir, filename), `${JSON.stringify(base, null, 2)}\n`, 'utf8');
  return filename;
}

function injectIosHeadTags(html, { appTitle, iconPrefix, manifestFilename }) {
  if (!/<\/head>/i.test(html)) return html;
  let out = html;

  const iconHref = `${iconPrefix}apple-touch-icon.png`;
  const manifestHref = `${iconPrefix}${manifestFilename}`;
  const escapedTitle = escapeHtmlAttr(appTitle);

  // Detect indentation from existing <meta> or <title> tag inside <head>
  const indentMatch = out.match(/\n([ \t]+)<(?:meta|title|link)\b/i);
  const indent = indentMatch ? indentMatch[1] : '  ';

  // Ensure viewport-fit=cover on existing viewport meta (if missing)
  out = out.replace(/<meta\b[^>]*name=["']viewport["'][^>]*>/i, (tag) => {
    if (/viewport-fit\s*=/i.test(tag)) return tag;
    return tag.replace(/content=(["'])([^"']*)\1/i, (_, q, val) => `content=${q}${val.trim()}, viewport-fit=cover${q}`);
  });

  const additions = [];
  if (!/<meta\b[^>]*name=["']viewport["']/i.test(out)) {
    additions.push(`${indent}<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />`);
  }
  if (/<link\b[^>]*rel=["']apple-touch-icon["']/i.test(out)) {
    // Normalize existing apple-touch-icon href to our generated file
    out = out.replace(
      /<link\b[^>]*rel=["']apple-touch-icon["'][^>]*>/i,
      `<link rel="apple-touch-icon" sizes="180x180" href="${iconHref}" />`
    );
  } else {
    additions.push(`${indent}<link rel="apple-touch-icon" sizes="180x180" href="${iconHref}" />`);
  }

  if (!/<meta\b[^>]*name=["']apple-mobile-web-app-capable["']/i.test(out)) {
    additions.push(`${indent}<meta name="apple-mobile-web-app-capable" content="yes" />`);
  }
  if (!/<meta\b[^>]*name=["']apple-mobile-web-app-title["']/i.test(out)) {
    additions.push(`${indent}<meta name="apple-mobile-web-app-title" content="${escapedTitle}" />`);
  }
  if (!/<meta\b[^>]*name=["']apple-mobile-web-app-status-bar-style["']/i.test(out)) {
    additions.push(`${indent}<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`);
  }
  if (!/<link\b[^>]*rel=["']manifest["']/i.test(out)) {
    additions.push(`${indent}<link rel="manifest" href="${manifestHref}" />`);
  }

  if (additions.length === 0) return out;
  return out.replace(/([ \t]*)<\/head>/i, `${additions.join('\n')}\n$1</head>`);
}

// ---------------------------------------------------------------------------
// Process one app directory
// ---------------------------------------------------------------------------
async function processApp({
  assetDir,
  searchDirs = [],
  htmlPath,
  iconPrefix,
  slug,
  titleOverride,
  previewPath,
  renderer,
  browser,
  chromeBin,
  force = false,
}) {
  fs.mkdirSync(assetDir, { recursive: true });
  const html = htmlPath && fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : '';
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const rawTitle = titleOverride || (titleMatch ? titleMatch[1] : slug);
  const meta = deriveAppMeta(rawTitle, slug);

  const themeMatch = html.match(/<meta[^>]*name=["']theme-color["'][^>]*content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']theme-color["']/i);
  const themeColor = themeMatch ? themeMatch[1] : null;

  const existingManifest = readExistingManifest(assetDir, html, slug);
  const manifestBg = existingManifest.data?.background_color || existingManifest.data?.theme_color || null;

  const targetAppleIcon = path.join(assetDir, 'apple-touch-icon.png');
  const needsRender = force
    || !fs.existsSync(targetAppleIcon)
    || !fs.existsSync(path.join(assetDir, 'icon-192.png'))
    || !fs.existsSync(path.join(assetDir, 'icon-512.png'));

  let palette = buildPaletteFromHints({ slug, themeColor, manifestBg, previewRgbSamples: null });

  if (needsRender) {
    const customSource = findCustomSource(assetDir, html, slug, searchDirs);
    const previewSamples =
      renderer === 'playwright'
        ? await samplePreviewWithPlaywright(browser, previewPath)
        : samplePreviewWithMagick(previewPath);

    palette = buildPaletteFromHints({
      slug,
      themeColor,
      manifestBg,
      previewRgbSamples: previewSamples,
    });

    // Special curated look-dev palette for Slop Garden root site
    if (slug === 'slop-garden') {
      palette = {
        bgTop: '#292524',
        bgBottom: '#0C0A09',
        bgFlat: '#1C1917',
        accent: '#34D399',
        accent2: '#059669',
        glyph: '#F5F5F4',
        badgeGlyph: '#0C0A09',
      };
    }

    const renderOpts = customSource?.kind === 'raster'
      ? { rasterPath: customSource.filePath, bgHex: palette.bgFlat }
      : customSource?.kind === 'svg'
        ? { svg: customSource.svg, bgHex: customSource.bgColor || palette.bgFlat }
        : { svg: buildProceduralIconSvg({ monogram: meta.monogram, palette, slug }), bgHex: palette.bgFlat };

    const masterRgb =
      renderer === 'playwright'
        ? await renderMasterWithPlaywright(browser, renderOpts)
        : renderMasterWithChrome(chromeBin, renderOpts);

    for (const spec of EXPORT_SPECS) {
      const scaled = downsampleRgbArea(masterRgb, MASTER_SIZE, MASTER_SIZE, spec.size, spec.size);
      const png = encodeRgb24Png(scaled, spec.size, spec.size);
      fs.writeFileSync(path.join(assetDir, spec.file), png);
    }
    const sourceLabel = customSource ? `custom-${customSource.kind}` : `monogram:${meta.monogram}`;
    console.log(`[ios-icons] ${slug}: generated 180/192/512 PNGs (${sourceLabel}, bg=${renderOpts.bgHex}, accent=${palette.accent})`);
  }

  const manifestFilename = writeManifest({ dir: assetDir, existingManifest, meta, palette });

  if (htmlPath && fs.existsSync(htmlPath)) {
    const updated = injectIosHeadTags(html, {
      appTitle: meta.shortName,
      iconPrefix,
      manifestFilename,
    });
    if (updated !== html) {
      fs.writeFileSync(htmlPath, updated.replace(/\r\n/g, '\n'), 'utf8');
    }
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const args = parseArgs(process.argv);

  if (args.verify) {
    const info = verifyPngFile(args.verify, args.size);
    console.log(`OK ${args.verify}: ${info.width}x${info.height}, bitDepth=${info.bitDepth}, colorType=${info.colorType} (RGB 24-bit no alpha), sRGB=${info.hasSrgb}`);
    return;
  }

  // Choose renderer
  let renderer = args.renderer;
  let browser = null;
  let chromium = null;
  let chromeBin = null;
  if (renderer === 'auto' || renderer === 'playwright') {
    chromium = tryLoadPlaywright(args.pwModule);
    if (chromium) {
      renderer = 'playwright';
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
    } else if (renderer === 'playwright') {
      throw new Error('Playwright renderer requested but playwright-core was not found.');
    } else {
      chromeBin = findChromeExecutable();
      if (chromeBin && hasMagick()) {
        renderer = 'chrome';
      } else {
        throw new Error('Neither playwright-core nor google-chrome + ImageMagick (magick) is available to render iOS icons.');
      }
    }
  } else if (renderer === 'chrome') {
    chromeBin = findChromeExecutable();
    if (!chromeBin || !hasMagick()) {
      throw new Error('Chrome renderer requires google-chrome/chromium and ImageMagick (magick).');
    }
  }

  try {
    if (args.backfillSite) {
      const regPath = path.resolve('projects.json');
      const reg = fs.existsSync(regPath)
        ? JSON.parse(fs.readFileSync(regPath, 'utf8'))
        : { projects: [] };

      const targets = [];
      const seen = new Set();

      for (const p of reg.projects) {
        seen.add(p.slug);
        targets.push({
          slug: p.slug,
          title: p.title,
          assetDir: path.resolve(p.site_path || `public/${p.slug}`),
          htmlPath: path.resolve(p.astro_page || `src/pages/${p.slug}.astro`),
          iconPrefix: `/${p.slug}/`,
          previewPath: path.resolve('public/previews', `${p.log_slug || p.slug}.jpg`),
        });
      }

      // Include legacy standalone pages in src/pages/
      for (const entry of fs.readdirSync(path.resolve('src/pages'), { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.astro')) continue;
        const slug = entry.name.replace(/\.astro$/, '');
        if (slug === 'index' || slug === 'about' || seen.has(slug)) continue;
        targets.push({
          slug,
          title: null,
          assetDir: path.resolve('public', slug),
          htmlPath: path.resolve('src/pages', entry.name),
          iconPrefix: `/${slug}/`,
          previewPath: path.resolve('public/previews', `${slug}.jpg`),
        });
      }

      // Include Slop Garden root site itself
      targets.push({
        slug: 'slop-garden',
        titleOverride: 'Slop Garden',
        assetDir: path.resolve('public'),
        htmlPath: path.resolve('src/layouts/Layout.astro'),
        iconPrefix: '/',
        previewPath: null,
      });

      for (const t of targets) {
        await processApp({ ...t, renderer, browser, chromeBin, force: args.force });
      }
      console.log(`[ios-icons] Backfill complete across ${targets.length} app(s) + site root using ${renderer}.`);
      return;
    }

    if (!args.dist) {
      throw new Error('Specify --dist <dir>, --backfill-site, or --verify <png>.');
    }

    const absDist = path.resolve(args.dist);
    const indexHtml = path.join(absDist, 'index.html');
    const inferredSlug = args.slug || path.basename(process.cwd()).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    await processApp({
      assetDir: absDist,
      searchDirs: [path.resolve('public'), process.cwd()],
      htmlPath: fs.existsSync(indexHtml) ? indexHtml : null,
      iconPrefix: './',
      slug: inferredSlug,
      titleOverride: args.title || null,
      previewPath: args.preview ? path.resolve(args.preview) : null,
      renderer,
      browser,
      chromeBin,
      force: args.force,
    });
  } finally {
    if (browser) await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
