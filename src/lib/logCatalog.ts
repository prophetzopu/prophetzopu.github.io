import fs from 'node:fs';
import path from 'node:path';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { FEATURED_SLUGS } from '../data/featured';

export type EntryType = 'game' | 'tool' | 'reference' | 'post';

export interface TypeMeta {
  id: EntryType;
  label: string;
  count: number;
}

export interface CatalogItem {
  slug: string;
  title: string;
  displayTitle: string;
  summary: string;
  type: EntryType;
  typeLabel: string;
  /** Backwards-compatible alias for `type` */
  category: EntryType;
  categoryLabel: string;
  topic: string | null;
  tags: string[];
  date: string;
  shortDate: string;
  fullDate: string;
  updated: string | null;
  updatedShortDate: string | null;
  updatedFullDate: string | null;
  activityDate: string;
  activityShortDate: string;
  activityFullDate: string;
  playUrl: string | null;
  playLabel: string;
  previewUrl: string | null;
  bodyHtml: string;
  changelogHtml: string | null;
}

export interface TagCount {
  tag: string;
  count: number;
}

export interface SearchIndexItem {
  slug: string;
  title: string;
  summary: string;
  type: EntryType;
  typeLabel: string;
  tags: string[];
  playUrl: string | null;
  postUrl: string;
}

export interface CatalogData {
  items: CatalogItem[];
  games: CatalogItem[];
  tools: CatalogItem[];
  references: CatalogItem[];
  posts: CatalogItem[];
  featured: CatalogItem[];
  latestPosts: CatalogItem[];
  types: TypeMeta[];
  tagCounts: TagCount[];
  searchIndex: SearchIndexItem[];
  playableCount: number;
  writingCount: number;
}

interface ProjectRecord {
  slug: string;
  log_slug?: string;
  title?: string;
  last_release_tag?: string | null;
}

export const TYPE_DEFINITIONS: { id: EntryType; label: string; plural: string; href: string }[] = [
  { id: 'game', label: 'Game', plural: 'Games', href: '/games' },
  { id: 'tool', label: 'Tool', plural: 'Tools', href: '/tools' },
  { id: 'reference', label: 'Reference', plural: 'Reference', href: '/reference' },
  { id: 'post', label: 'Post', plural: 'Blog', href: '/blog' },
];

export const TYPE_LABELS: Record<EntryType, string> = {
  game: 'Game',
  tool: 'Tool',
  reference: 'Reference',
  post: 'Post',
};

export const TYPE_ROUTES: Record<EntryType, { href: string; label: string }> = {
  game: { href: '/games', label: 'Games' },
  tool: { href: '/tools', label: 'Tools' },
  reference: { href: '/reference', label: 'Reference' },
  post: { href: '/blog', label: 'Blog' },
};

const BUILD_SUFFIX_RE = /\s*[—–-]\s*(?:Resonant Edition\s*)?Build & Deploy$/i;
const PLAY_LINK_RE = /^\[((?:Play|Use|Launch|Try)[^\]]*?)\]\((\/[a-z0-9/_-]+)\)/im;
const PREVIEW_EXTENSIONS = ['webp', 'jpg', 'jpeg', 'png'];

// Discover co-located images inside src/content/log/<slug>/ at build time
const localLogImages = import.meta.glob<{ default: ImageMetadata }>(
  '../content/log/**/*.{png,jpg,jpeg,webp}',
  { eager: true }
);

export function entrySlug(entry: { id: string }): string {
  return entry.id.replace(/\/index\.md$/, '');
}

export function cleanDisplayTitle(rawTitle: string): string {
  return rawTitle.replace(BUILD_SUFFIX_RE, '').trim();
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatFullDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function loadProjectsByLogSlug(): Map<string, ProjectRecord> {
  const map = new Map<string, ProjectRecord>();
  const registryPath = path.resolve(process.cwd(), 'projects.json');
  if (!fs.existsSync(registryPath)) return map;

  try {
    const raw = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
    for (const p of raw.projects ?? []) {
      const key = p.log_slug || p.slug;
      if (key) map.set(key, p);
    }
  } catch {
    // Ignore malformed registry so builds remain resilient
  }
  return map;
}

function pageOrPublicExists(slug: string): boolean {
  const astroPage = path.resolve(process.cwd(), 'src/pages', `${slug}.astro`);
  const publicDir = path.resolve(process.cwd(), 'public', slug);
  return fs.existsSync(astroPage) || fs.existsSync(publicDir);
}

function findPublicPreview(slug: string): string | null {
  for (const ext of PREVIEW_EXTENSIONS) {
    const candidate = path.resolve(process.cwd(), 'public/previews', `${slug}.${ext}`);
    if (fs.existsSync(candidate)) {
      return `/previews/${slug}.${ext}`;
    }
  }
  return null;
}

function findColocatedImage(rootSlug: string): string | null {
  const prefix = `../content/log/${rootSlug}/`;
  const matches = Object.entries(localLogImages)
    .filter(([key]) => key.startsWith(prefix))
    .sort(([a], [b]) => {
      const aBase = path.basename(a).toLowerCase();
      const bBase = path.basename(b).toLowerCase();
      const aCover = aBase.startsWith('cover.') ? 0 : 1;
      const bCover = bBase.startsWith('cover.') ? 0 : 1;
      if (aCover !== bCover) return aCover - bCover;
      return a.localeCompare(b);
    });

  return matches[0]?.[1]?.default?.src ?? null;
}

function resolveColocatedImagesInHtml(html: string, rootSlug: string): string {
  return html.replace(/src="\.\/([^"]+)"/g, (match, filename: string) => {
    const key = `../content/log/${rootSlug}/${filename}`;
    const resolved = localLogImages[key]?.default?.src;
    return resolved ? `src="${resolved}"` : match;
  });
}

function extractModalHtml(
  entry: CollectionEntry<'log'>,
  rootSlug: string,
  playUrl: string | null
): { bodyHtml: string; changelogHtml: string | null } {
  const rawHtml = entry.rendered?.html ?? '';
  if (!rawHtml) {
    return { bodyHtml: `<p>${entry.data.summary}</p>`, changelogHtml: null };
  }

  let working = resolveColocatedImagesInHtml(rawHtml, rootSlug);

  // Extract <details class="changelog">...</details> so it renders cleanly in its own collapsed block
  let changelogHtml: string | null = null;
  const changelogRe = /<details\b[^>]*class="[^"]*changelog[^"]*"[^>]*>([\s\S]*?)<\/details>/i;
  const changelogMatch = working.match(changelogRe);
  if (changelogMatch) {
    const inner = changelogMatch[1]
      .replace(/<summary>[\s\S]*?<\/summary>/i, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<h3[^>]*>\s*site-latest\s*\(([^)]+)\)\s*<\/h3>/gi, '<h4>Build $1</h4>')
      .trim();
    if (inner) {
      changelogHtml = inner;
    }
    working = working.replace(changelogRe, '');
  }

  // Strip standalone Play/Launch paragraph links inside body since the modal has a dedicated CTA button
  if (playUrl) {
    const escapedUrl = playUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const standalonePlayP = new RegExp(
      `<p>\\s*<a[^>]*href="${escapedUrl}"[^>]*>[^<]*<\\/a>\\s*<\\/p>`,
      'gi'
    );
    working = working.replace(standalonePlayP, '');
  }

  return {
    bodyHtml: working.trim(),
    changelogHtml,
  };
}

function cleanPlayLabel(rawLabel: string): string {
  return rawLabel.replace(/\s*[→➜]\s*$/, '').trim() || 'Play';
}

export function resolveEntryMeta(
  entry: CollectionEntry<'log'>,
  projectsByLogSlug: Map<string, ProjectRecord> = loadProjectsByLogSlug()
): {
  slug: string;
  playUrl: string | null;
  playLabel: string;
  previewUrl: string | null;
} {
  const slug = entrySlug(entry);
  const rootSlug = entry.data.versionOf ?? slug;
  const project = projectsByLogSlug.get(rootSlug);
  const body = entry.body ?? '';
  const bodyMatch = body.match(PLAY_LINK_RE);

  let playUrl: string | null = entry.data.playUrl ?? null;
  const playLabel = bodyMatch ? cleanPlayLabel(bodyMatch[1]) : 'Play';

  if (!playUrl && project && pageOrPublicExists(project.slug)) {
    playUrl = `/${project.slug}`;
  }
  if (!playUrl && pageOrPublicExists(rootSlug)) {
    playUrl = `/${rootSlug}`;
  }
  if (!playUrl && bodyMatch && !bodyMatch[2].startsWith('/log/')) {
    playUrl = bodyMatch[2];
  }

  let previewUrl: string | null = entry.data.cover ?? null;
  if (!previewUrl) {
    previewUrl = findPublicPreview(rootSlug);
  }
  if (!previewUrl) {
    previewUrl = findColocatedImage(rootSlug);
  }

  return {
    slug,
    playUrl,
    playLabel,
    previewUrl,
  };
}

export async function getCatalogData(): Promise<CatalogData> {
  const entries = (await getCollection('log')).filter((e) => !e.data.versionOf);
  const projectsByLogSlug = loadProjectsByLogSlug();

  const items: CatalogItem[] = entries.map((entry) => {
    const meta = resolveEntryMeta(entry, projectsByLogSlug);
    const activity = entry.data.updated ?? entry.data.date;
    const type: EntryType = entry.data.type;
    const typeLabel = TYPE_LABELS[type];
    const displayTitle = cleanDisplayTitle(entry.data.title);
    const { bodyHtml, changelogHtml } = extractModalHtml(entry, meta.slug, meta.playUrl);

    return {
      slug: meta.slug,
      title: entry.data.title,
      displayTitle,
      summary: entry.data.summary,
      type,
      typeLabel,
      category: type,
      categoryLabel: typeLabel,
      topic: entry.data.topic ?? null,
      tags: entry.data.tags ?? [],
      date: entry.data.date.toISOString(),
      shortDate: formatShortDate(entry.data.date),
      fullDate: formatFullDate(entry.data.date),
      updated: entry.data.updated?.toISOString() ?? null,
      updatedShortDate: entry.data.updated ? formatShortDate(entry.data.updated) : null,
      updatedFullDate: entry.data.updated ? formatFullDate(entry.data.updated) : null,
      activityDate: activity.toISOString(),
      activityShortDate: formatShortDate(activity),
      activityFullDate: formatFullDate(activity),
      playUrl: meta.playUrl,
      playLabel: meta.playLabel,
      previewUrl: meta.previewUrl,
      bodyHtml,
      changelogHtml,
    };
  });

  // Sort reverse-chronologically by activityDate (updated ?? date), deterministic tie-break
  items.sort(
    (a, b) =>
      b.activityDate.localeCompare(a.activityDate) ||
      b.date.localeCompare(a.date) ||
      a.displayTitle.localeCompare(b.displayTitle)
  );

  const itemBySlug = new Map(items.map((item) => [item.slug, item]));

  const games = items.filter((item) => item.type === 'game');
  const tools = items.filter((item) => item.type === 'tool');
  const references = items
    .filter((item) => item.type === 'reference')
    .sort((a, b) => a.displayTitle.localeCompare(b.displayTitle));
  const posts = items.filter((item) => item.type === 'post');

  // Home Showcase curated picks in the exact order defined in src/data/featured.ts
  const featured = FEATURED_SLUGS
    .map((slug) => itemBySlug.get(slug))
    .filter((item): item is CatalogItem => Boolean(item));

  // Compact "Latest Posts" strip on Home (most recently published/updated write-ups)
  const latestPosts = items.slice(0, 6);

  const typeCounts = new Map<EntryType, number>();
  const tagCountsMap = new Map<string, number>();

  for (const item of items) {
    typeCounts.set(item.type, (typeCounts.get(item.type) ?? 0) + 1);
    for (const tag of item.tags) {
      tagCountsMap.set(tag, (tagCountsMap.get(tag) ?? 0) + 1);
    }
  }

  const types: TypeMeta[] = TYPE_DEFINITIONS.map((def) => ({
    id: def.id,
    label: def.plural,
    count: typeCounts.get(def.id) ?? 0,
  }));

  const tagCounts: TagCount[] = Array.from(tagCountsMap.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  const searchIndex: SearchIndexItem[] = items.map((item) => ({
    slug: item.slug,
    title: item.displayTitle,
    summary: item.summary,
    type: item.type,
    typeLabel: item.typeLabel,
    tags: item.tags,
    playUrl: item.playUrl,
    postUrl: `/log/${item.slug}`,
  }));

  const playableCount = items.filter((item) => item.playUrl !== null).length;
  const writingCount = posts.length;

  return {
    items,
    games,
    tools,
    references,
    posts,
    featured,
    latestPosts,
    types,
    tagCounts,
    searchIndex,
    playableCount,
    writingCount,
  };
}
