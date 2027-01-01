# Log content guide

Longer reference for the `log-entry` skill. The schema lives in
`src/content.config.ts`; the display logic lives in
`src/pages/log/index.astro` and `src/pages/log/[...slug].astro`.

## Entry layout

```text
src/content/log/
├── welcome-to-the-journal/
│   └── index.md
├── obsidian-self-hosted-live-sync-with-couchdb/
│   ├── index.md
│   ├── tailscale-console.png
│   └── ...
└── flyborg-build/
    ├── index.md                  <- current
    └── 2026-06-20/
        └── index.md              <- archive
```

- One entry per directory, always named `index.md`.
- The slug is the directory path with `/index.md` removed.
- Assets live beside the Markdown and are referenced relatively.
- Nested dated directories are version archives, not separate posts.

## Frontmatter examples

New essay:

```yaml
---
title: So Much for Only Using Free AI
date: 2026-12-10
summary: I caved and bought a month of Google AI Pro to prototype game ideas — and ended up with five playable experiments in about an hour.
type: post
tags:
  - ai
  - game-dev
  - workflow
  - meta
---
```

Current version after an update:

```yaml
---
title: Flyborg — Build & Deploy
date: 2026-06-20
updated: 2026-06-25
summary: A dark absurdist cyberpunk bullet-hell game about a cybernetic fly purging biological deviants (frogs) from the marsh.
type: game
tags:
  - game-dev
  - phaser
  - typescript
---
```

Archived version:

```yaml
---
title: Flyborg — Build & Deploy
date: 2026-06-20
summary: Built and deployed a Phaser 3 bullet-hell game about a cybernetic fly fighting mutant frogs.
type: game
tags:
  - game-dev
  - phaser
  - typescript
versionOf: flyborg-build
---
```

Notes:

- `date` is always the date of that version. The archive's directory date and
  its `date` field should match.
- Only the current entry gets `updated`. Archived entries must not have it,
  because the detail page treats `updated` as "this is the current version".
- A root entry must not have `versionOf`.
- `versionOf` must equal the root directory name, not a nested path.

## Writing the body — 3 post formats

Pick the format that best matches the entry so posts do not all feel identical:

1. **Build Log** — full project walkthrough: what it is, core loop or feature bullets, notable technical choices, honest rough edges, and a launch link.
2. **Field Note / Quick Ship** — brief 2–3 paragraph update with a screenshot or preview, explaining what shipped or changed and why.
3. **Architecture / Deep Dive** — zooms in on a single technical problem, trade-off, or system design choice and walks through the solution with concrete details.

General guidelines:

- Open with the concrete thing: what was built, what happened, or the point.
- Use `##` headings to break up long pieces; avoid `#`.
- Use bullet lists for feature sets and steps.
- Include a play link for games: `[Play Flyborg →](/flyborg)`.
- For tutorials, use fenced code blocks with a language and explain the
  non-obvious settings.
- Keep it honest. Notes about what is rough, unfinished, or surprising are part
  of the site's voice.

## Tags

Use 2-4 short, lowercase tags. Reuse existing tags where possible:

`ai`, `game`, `game-dev`, `threejs`, `phaser`, `typescript`, `canvas`,
`prototype`, `story`, `stealth`, `action`, `rpg`, `react`, `tool`, `meta`,
`site`, `workflow`, `tutorial`.

Tags are matched by the search box on `/log`, so missing tags makes an entry
harder to find. `validate-log.mjs --strict` fails on missing or malformed tags.

## Common pitfalls

- **Wrong date type:** use an unquoted `YYYY-MM-DD`; the schema parses it to a
  `Date`.
- **SLUG change:** changing the directory renames the URL and breaks links. Only
  do it when the user asks.
- **Archive date mismatch:** the archived file's `date` must equal its dated
  directory. The update script handles this automatically.
- **Both versions identical:** after `update-entry.mjs`, actually rewrite the
  current body. The archive is a snapshot, not a duplicate post.
- **Relative asset paths:** `./image.png` works because the page is served at
  `/log/<slug>/`; root-absolute paths for site pages are still fine.
- **Duplicate update on the same day:** `--archive-date` must be unique. If the
  same-day archive already exists, choose another date or merge the change into
  the existing current entry instead.
