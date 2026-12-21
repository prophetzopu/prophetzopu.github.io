# Slop Garden — Architecture & Conventions

This document guides AI coding assistants working on this project. Always read it first.
Also read `docs/BLUEPRINT.md` for the project's philosophy, manifesto, and high-level concept.

## Stack

- **Framework:** Astro 6 (static output)
- **Styling:** Tailwind CSS v4 (class-based dark mode via `@custom-variant`)
- **Content:** Astro Content Collections (Markdown, Zod-validated frontmatter)
- **Node:** >=22.12.0

## Design principle: build for scale

Prefer patterns that scale — content collections with validated schemas over hardcoded data, dynamic routes over manual pages, components over repetition. Every hardcoded array or inline string is a candidate for extraction into the content layer or a reusable component.

## Reusable skills

Project workflows are packaged as skills in `.claude/skills/` (OpenCode also discovers that path for compatibility):

- **`log-entry`** — create a new log post, archive/update an existing one, and validate content. Scripts: `new-entry.mjs`, `update-entry.mjs`, `validate-log.mjs`.
- **`publish-site`** — preflight, build, publish to GitHub Pages, and verify live URLs. Scripts: `preflight.mjs`, `verify-publish.mjs`. Preflight also fails if a standalone page has a plain `<style>` block plus runtime DOM injection (the Astro scoping bug).

Load the relevant skill before starting one of these tasks. Run scripts from the project root.

## Content Collections

All content lives in `src/content/` as Markdown files with YAML frontmatter. Collections are defined in `src/content.config.ts` using the `glob` loader (Astro 6 API).

There is a single **Log** collection. Every entry goes here — projects, notes, tutorials, and random thoughts all share one stream.

### Adding content

| Collection | Location | Schema |
|-----------|----------|--------|
| **Log** | `src/content/log/<slug>/index.md` | `title`, `date`, `summary`, `tags?` |

To add content:
1. Create a new directory in `src/content/log/`, e.g. `src/content/log/my-entry/`.
2. Place an `index.md` file inside with the required frontmatter.
3. Additional assets (images, etc.) go in the same directory — reference them with relative paths.
4. Frontmatter is validated against its Zod schema in `src/content.config.ts`.
5. The slug is derived from the directory name via `entry.id.replace(/\/index\.md$/, '')` (e.g., `my-entry/index.md` → `/log/my-entry`). Subdirectory nesting creates nested slugs (e.g. `my-entry/2026-06-20/index.md` → `/log/my-entry/2026-06-20`), which is how version archives work.

**Important:** Always include relevant `tags` in the frontmatter. Tags power the search feature on the log listing page. Use short, lowercase, single-word tags that describe the entry's topic (e.g. `obsidian`, `self-hosting`, `tutorial`, `meta`).

### Referencing content

Use `getCollection('log')` to load all entries and `getEntry()` for a single entry. Render content with `render()` from `astro:content` (Astro 6 API).

## Pages

- `src/pages/index.astro` — Home page
- `src/pages/log/index.astro` — Log listing (reads from content collection)
- `src/pages/log/[...slug].astro` — Individual log entry (rest route supports nested slugs for version archives like `/log/flyborg-build/2026-06-20`)

## Styling

- All Tailwind classes use `dark:` variants for dark mode support.
- The `dark` class is toggled on `<html>` via a flash-prevention inline script in `Layout.astro`.
- Theme preference is persisted in `localStorage` under the `theme` key (`"system"` | `"light"` | `"dark"`).
- Default theme is `"system"` (follows OS preference).

## Layout

`src/layouts/Layout.astro` wraps all pages. It includes:
- Global CSS import (Tailwind)
- SEO meta tags
- Theme toggle inline script
- Navigation header with theme buttons
- Footer

## Adding a new page

1. Create a `.astro` file in `src/pages/` following the directory structure.
2. Use `import Layout from '../layouts/Layout.astro'` and wrap content in `<Layout>`.
3. All color classes should include `dark:` variants.
4. For content-driven pages, prefer Astro Content Collections over hardcoded data.

## Theme toggle

Three-button group (system / light / dark) in the header. The JS in `Layout.astro` handles:
- Flash prevention (inline script in `<head>`)
- Click handling and localStorage persistence (deferred script)
- System preference change listener (auto-switches in "system" mode)

## Publishing external web projects (games, standalone apps)

When asked to build or update an external web project (e.g. a Phaser/Vite game) and publish it here, follow this workflow:

**Important: Always ask the user for the project's directory path.** Do not guess or assume a location from previous conversation context — the user may have moved it or be referring to a different project entirely.

### 1. Build the project & ensure a bespoke iOS app icon

- Every linked project should include a custom app icon at `public/icon.svg` (or `public/icon.png`; `public/icon-<slug>.svg` for monorepos) following the iOS Look-Dev spec: full-bleed `1024×1024` square, strictly opaque background (no pre-rounded corners, borders, or transparency), single bold silhouette centered in the 65–70% safe zone.
- CI (`reusable-project-release.yml`) runs `scripts/generate-ios-icons.mjs` to render verified opaque 24-bit sRGB PNGs (`apple-touch-icon.png` `180×180`, `icon-192.png`, `icon-512.png`), create/update `manifest.webmanifest` (or existing `manifest.json`), and inject missing iOS `<head>` tags automatically.
- `cd` to the project directory and run its build command (check `package.json` scripts).
- Fix any build errors (TS strict mode issues like unused imports, definite assignments, null checks are common).

### 2. Copy built assets

- Copy the JS bundle from the project's `dist/assets/` to `public/<slug>/assets/`.
- Do NOT copy the project's `index.html` into `public/` — Astro's dev server does not serve `public/` subdirectory `index.html` files as directory indexes. Instead, create an Astro page.

### 3. Clean up old files

- After copying the new bundle, delete any old bundle files from `public/<slug>/assets/` that are no longer referenced.
- Run `git status` to confirm no stale files are lingering and the diff only shows the intended changes.

### 4. Create an Astro page

Create `src/pages/<slug>.astro` as a standalone HTML page (no `Layout` wrapper) for fullscreen experiences like games:

```astro
---
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Game Title</title>
    <style is:global>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 100%; height: 100%; overflow: hidden; background: #000; }
      #game-container { width: 100%; height: 100%; }
    </style>
  </head>
  <body>
    <div id="game-container"></div>
    <script type="module" src="/<slug>/assets/<bundle-hash>.js"></script>
  </body>
</html>
```

**Always mark inline `<style>` blocks on standalone pages with `is:global`** (or `is:inline`). Astro scopes `<style>` blocks by default: it rewrites selectors to target a `data-astro-cid-…` attribute and only tags elements that exist in the template at build time. Standalone game pages build much of their UI at runtime from JavaScript — overlay modals, "Try Again" buttons, level select, dialogue choices, HUD pills, etc. Those injected elements never receive the scoping attribute, so on the built site they fall back to unstyled browser defaults even though they look fine when the original game `index.html` is opened from disk. `is:global` keeps the CSS bundled and minified but applies it to the whole page, including runtime-generated markup. Because a standalone page's CSS is still only loaded on that page, nothing leaks site-wide.

### 5. Create a log entry

Create `src/content/log/<slug>/index.md` with a summary and a link to the deployed page:

```markdown
---
title: My Project — Build & Deploy
date: YYYY-MM-DD
summary: Brief description.
tags:
  - tag1
  - tag2
---

Description text.

[Play it →](/<slug>)
```

#### Updating an existing entry

Each version is a separate file under the slug directory. The current version is `index.md` and archived versions go in date-stamped subdirectories.

1. Add `updated: YYYY-MM-DD` to the frontmatter of `src/content/log/<slug>/index.md`.
2. Update the body content to describe the current state.
3. Create `src/content/log/<slug>/YYYY-MM-DD/index.md` with the old frontmatter and body, adding `versionOf: <slug>` to its frontmatter.

Example — updating `flyborg-build`:

```
src/content/log/flyborg-build/
├── index.md               ← current version (has updated: 2026-06-25)
└── 2026-06-20/
    └── index.md           ← archived version (has versionOf: flyborg-build)
```

The `versionOf` field (already in the Zod schema) links archival entries to their parent. The detail page automatically shows a version history bar and an "older version" banner on archived entries. Archived entries are hidden from the log listing page.

To add another update, repeat the same pattern — the new version becomes `index.md` and the old `index.md` moves to a new dated subdirectory.

### 6. Common pitfalls

- **Astro scoped styles vs. runtime DOM (buttons/overlays unstyled):** A plain `<style>` block is scoped by Astro. Any element created at runtime (via `innerHTML`, `insertAdjacentHTML`, `createElement`, `showOverlay(...)`, template-string markup, etc.) will **not** get the scoping attribute, so its styles silently disappear on the built site. This typically shows up as game buttons/overlays looking unstyled or "missing styles" only on the hosted site, while the original `index.html` opened from disk looks fine. Fix: use `<style is:global>` (or `is:inline`) on standalone pages. The preflight script fails on this pattern; see step 4.
- **Relative paths in bundled JS:** The game's `index.html` may use absolute paths like `/assets/foo.js`. The Astro page should use absolute paths from the site root (e.g. `/slug/assets/foo.js`) — not relative paths — since Astro may serve the page from a subdirectory.
- **Phaser scaling:** Games at fixed resolution (e.g. 800x600) need `Phaser.Scale.FIT` + `CENTER_BOTH` in the config to fill the viewport. Without this they appear as a tiny square.
- **External network deps during load:** Don't load dummy assets from external URLs in loading screens — they'll hang if unreachable.
- **Hash changes:** Each rebuild of the external project changes the JS bundle hash. Update both the Astro page's script `src` and remove the old asset file.

## Commands

```sh
npm run dev       # Start dev server
npm run build     # Build to dist/
npm run preview   # Preview built output
```
