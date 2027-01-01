---
name: Log Entry
description: Create, update, or version a Slop Garden log entry under src/content/log, including frontmatter conventions, tags, summaries, version archives, and validation scripts.
---

# Log Entry

Use this skill whenever you add a post to the log or revise an existing one.
Every entry is one Markdown file at `src/content/log/<slug>/index.md` and is
validated by the Zod schema in `src/content.config.ts`.

## Before writing

1. Read 2-3 recent entries for voice and structure, especially:
   - `src/content/log/bad-weather/index.md` (project write-up)
   - `src/content/log/so-much-for-only-using-free-ai/index.md` (essay)
   - `src/content/log/obsidian-self-hosted-live-sync-with-couchdb/index.md` (tutorial with images)
2. Decide the slug. It is the URL: lowercase kebab-case, short, stable
   (`/log/<slug>`). Never change a published slug unless the user asks.
3. Decide the title, a one-sentence `summary`, and 2-4 lowercase kebab-case
   `tags`. Tags power search on `/log`.
4. Use today's date for new entries unless the user specifies otherwise.

Frontmatter schema:

| Field       | Required | Notes                                                        |
| ----------- | -------- | ------------------------------------------------------------ |
| `title`     | yes      | Human-readable title, shown in listings and page header.     |
| `date`      | yes      | `YYYY-MM-DD`, original publication date.                     |
| `summary`   | yes      | One sentence, shown in cards, search, and listings.          |
| `type`      | yes      | Strict enum: `game` \| `tool` \| `reference` \| `post`.      |
| `topic`     | no       | Optional topic group for `reference` entries (glossary).     |
| `tags`      | no       | Required by convention; lowercase kebab-case.                |
| `updated`   | no       | Set only on the current version after a revision.            |
| `versionOf` | no       | Set only on archived versions; points at the root slug.      |

Choose `type` strictly (do not misclassify tools or reference apps as `game`):

- `game` — playable games and game prototypes (listed on `/games`).
- `tool` — interactive non-game web apps, calculators, dashboards, utilities (listed on `/tools`).
- `reference` — research apps, pattern guides, glossaries, knowledge indexes (listed on `/reference`, grouped by `topic`).
- `post` — standalone essays, tutorials, and notes with no live web app (listed on `/blog`).

## Create a new entry

Run from the project root:

```sh
node .claude/skills/log-entry/scripts/new-entry.mjs <slug> \
  --type <game|tool|reference|post> \
  --title "Human Title" \
  --summary "One-sentence summary." \
  --tags tag1,tag2
```

`--title` defaults to a title-cased slug and `--date YYYY-MM-DD` defaults to
today. `--summary` is required. Add the body with `--body "..."`,
`--body-file path`, or by editing the generated file. The script refuses to
overwrite an existing entry; use the update workflow instead.

Then:

1. Replace the generated body placeholder. Write real prose, not a stub.
2. Keep summaries to one sentence; keep titles concrete.
3. If the post references assets, put them beside the Markdown file and use
   relative paths such as `![Alt text](./screenshot.png)`.
4. Link to site pages and games with root-absolute paths (`[Play →](/flyborg)`).
5. Run validation and a build:

```sh
node .claude/skills/log-entry/scripts/validate-log.mjs --strict --slug <slug>
npm run build
```

`--slug` limits validation to that entry and its archives, so an unrelated
pre-existing warning elsewhere does not block the new post. Run the validator
without `--slug` to check the whole collection before publishing.

## Update an existing entry

Do not overwrite history. Archive the current version, then revise the current
entry:

```sh
node .claude/skills/log-entry/scripts/update-entry.mjs <slug>
```

The script:

1. Copies the current `index.md` to `src/content/log/<slug>/<old-version-date>/index.md`,
   sets its `date` to that snapshot date, adds `versionOf: <slug>`, and removes
   `updated` so the version bar labels it as an archive.
2. Adds or bumps `updated: <today>` on the current `index.md`.
3. Leaves the current body for you to rewrite.

`<old-version-date>` is the current entry's `updated` date if present, otherwise
its `date`. Use `--date`, `--archive-date`, `--title`, `--summary`, `--tags`,
`--body`, or `--body-file` when the defaults are not right.

After the script:

1. Rewrite the current body to describe the new state.
2. Refresh `summary` and `tags` if the story changed.
3. Do not edit the archived snapshot unless it is factually wrong; it is a
   historical record.
4. Validate and build as above.

Resulting layout:

```text
src/content/log/flyborg-build/
├── index.md                  <- current (has updated:)
└── 2026-06-20/
    └── index.md              <- archived (has versionOf:)
```

The listing page hides entries with `versionOf`; the detail page builds the
version bar automatically. See `references/content-guide.md` for more examples
and pitfalls.

## Validation script

`validate-log.mjs` checks slugs, frontmatter fields, date ordering, archive
links, directory/date agreement, tags, empty bodies, and TODO placeholders. It
does not replace the Zod schema; always run `npm run build` before publishing.

- `--slug <slug>` validates only one root entry and its archives.
- `--strict` makes warnings (missing tags, short bodies, future dates) fail.
- Warnings are still printed by default.

## Editorial conventions

- Write in the site's voice: first person, direct, specific, honest. Avoid
  marketing tone and filler.
- Prefer short paragraphs, `##` section headings, and bullet lists for features.
- Use bold for UI labels and key terms sparingly.
- For project/blog posts, pick one of three distinct formats to keep writing varied:
  - **Build Log** — full project walkthrough: what it is, core loop/features, notable technical choices, and what is rough or next.
  - **Field Note / Quick Ship** — brief 2–3 paragraph update plus a screenshot/link focusing on what shipped and why.
  - **Architecture / Deep Dive** — focused on one concrete technical problem, trade-off, or system design decision and how it was solved.
- For tutorials: keep commands copy-pasteable and include the gotchas.
- For updates: keep the same slug and title unless the project was renamed.
- Never leave `TODO` text, placeholder summaries, or empty bodies.
