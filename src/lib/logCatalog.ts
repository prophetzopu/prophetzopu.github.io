import fs from 'node:fs';
import path from 'node:path';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';

export interface CatalogItem {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  date: string;
  updated: string | null;
  activityDate: string;
  playUrl: string | null;
  playLabel: string;
  releaseTag: string | null;
  previewUrl: string | null;
}

export interface TagCount {
  tag: string;
  count: number;
}

export interface CatalogData {
  items: CatalogItem[];
  tagCounts: TagCount[];
  playableCount: number;
}

interface ProjectRecord {
  slug: string;
  log_slug?: string;
  title?: string;
  last_release_tag?: string | null;
}

// Discover co-located images inside src/content/log/<slug>/ at build time
const localLogImages = import.meta.glob<{ default: ImageMetadata }>(
  '../content/log/**/*.{png,jpg,jpeg,webp}',
  { eager: true }
);

const PREVIEW_EXTENSIONS = ['webp', 'jpg', 'jpeg', 'png'];
const PLAY_LINK_RE = /\[((?:Play|Use|Launch|Try)[^\]]*?)\]\((\/[a-z0-9/_-]+)\)/i;

export function entrySlug(entry: { id: string }): string {
  return entry.id.replace(/\/index\.md$/, '');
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
  releaseTag: string | null;
  previewUrl: string | null;
} {
  const slug = entrySlug(entry);
  const rootSlug = entry.data.versionOf ?? slug;
  const project = projectsByLogSlug.get(rootSlug);
  const body = entry.body ?? '';
  const bodyMatch = body.match(PLAY_LINK_RE);

  let playUrl: string | null = entry.data.playUrl ?? null;
  let playLabel = bodyMatch ? cleanPlayLabel(bodyMatch[1]) : 'Play';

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
    releaseTag: project?.last_release_tag ?? null,
    previewUrl,
  };
}

export async function getCatalogData(): Promise<CatalogData> {
  const entries = (await getCollection('log')).filter((e) => !e.data.versionOf);
  const projectsByLogSlug = loadProjectsByLogSlug();

  const items: CatalogItem[] = entries.map((entry) => {
    const meta = resolveEntryMeta(entry, projectsByLogSlug);
    const activity = entry.data.updated ?? entry.data.date;

    return {
      slug: meta.slug,
      title: entry.data.title,
      summary: entry.data.summary,
      tags: entry.data.tags ?? [],
      date: entry.data.date.toISOString(),
      updated: entry.data.updated?.toISOString() ?? null,
      activityDate: activity.toISOString(),
      playUrl: meta.playUrl,
      playLabel: meta.playLabel,
      releaseTag: meta.releaseTag,
      previewUrl: meta.previewUrl,
    };
  });

  // Default sort: latest activity descending (updated ?? date)
  items.sort((a, b) => b.activityDate.localeCompare(a.activityDate));

  const counts = new Map<string, number>();
  for (const item of items) {
    for (const tag of item.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  const tagCounts: TagCount[] = Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  const playableCount = items.filter((item) => item.playUrl !== null).length;

  return { items, tagCounts, playableCount };
}
