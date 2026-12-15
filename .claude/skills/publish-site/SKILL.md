---
name: Publish Site
description: Preflight, build, publish Slop Garden to GitHub Pages with scripts/publish.sh, and verify the live URLs afterwards.
---

# Publish Site

Use this skill when the user asks to publish, deploy, ship, or push the site
after writing a log entry, adding a game/project, or changing pages/styles.

## What publishing actually does

`npm run publish` runs `scripts/publish.sh`, which:

1. Builds the site into `dist/`.
2. Clones `https://github.com/prophetzopu/prophetzopu.github.io.git` into a
   temporary directory (or creates an orphan `master` if needed).
3. Copies `dist/.` over the clone, adds `.nojekyll`, commits, and pushes to
   `master`.
4. Deletes the temporary clone.

It publishes **built output only**. It does **not** commit or push this source
repository. This source repo currently has no git remote; source commits stay
local unless the user adds one. Say that explicitly rather than implying the
source was pushed.

Live site: <https://prophetzopu.github.io> (override with `SITE_URL`).

## Workflow

### 1. Review what will ship

```sh
git status --short
git diff --stat
```

Check that only intended files changed. For content, the important paths are
`src/content/log/`, `src/pages/`, and `public/`. Never delete public assets
unless you know nothing references them.

### 2. Commit the source changes (recommended)

The source repo has no remote, but a local commit keeps history and makes the
publish easy to explain. Stage specific paths rather than everything:

```sh
git add src public scripts AGENTS.md .claude
git commit -m "Add <short description>"
```

If AI assistance was substantial, match the existing co-author trailer:

```text
Co-authored-by: OpenCode <opencode@opencode.ai>
```

`dist/` and `node_modules/` are ignored. Do not commit them.

### 3. Run preflight

```sh
node .claude/skills/publish-site/scripts/preflight.mjs
```

This validates log entries, checks standalone pages for the Astro scoped-style
bug described below, prints source status, and runs `npm run build`.
`--skip-build` skips the build; `--no-validate` skips content validation;
`--no-style-check` skips the scoped-style scan; `--strict` makes content
warnings fail. Fix any failure before continuing.

**Scoped-style guard (games/standalone apps):** preflight inspects full-document
pages in `src/pages/` that have a plain `<style>` block *and* build DOM at
runtime (`innerHTML`, `insertAdjacentHTML`, `createElement`, `append`,
`appendChild`). Astro scopes such `<style>` blocks, so runtime-injected buttons
and overlays lose their styling on the built site even though the original
`index.html` looks fine from disk. The fix is `<style is:global>` (or
`is:inline`) on standalone pages — see `AGENTS.md` → "Publishing external web
projects". Do not work around this with `--no-style-check` unless you have
confirmed the block is intentionally scoped.

### 4. Publish

```sh
npm run publish
```

The script prints "Published successfully!" on success. "No changes detected"
means the built output is identical to the live site — not an error.

### 5. Verify the live site

Give GitHub Pages a moment, then check the pages that changed:

```sh
node .claude/skills/publish-site/scripts/verify-publish.mjs /log/<slug>/ /
```

The verifier retries for up to ~30 seconds by default. Useful options:

```sh
--base https://example.com   # different domain
--retries 10 --delay 3000    # more patience
--contains "Expected text"   # confirm the new content actually shipped
```

Report the verified URL(s) and the source commit hash.

## Troubleshooting

- **Build fails:** fix the Zod/frontmatter or Astro error and rerun preflight.
  Do not bypass the build.
- **Push rejected / authentication fails:** check `gh auth status` and the git
  credential helper. The script clones over HTTPS; it needs working GitHub
  credentials. Never print tokens or paste them into the repo.
- **"No changes detected":** the built output matches what is already live. If
  you expected a change, confirm the source edit is present and the build ran.
- **Live site still stale:** GitHub Pages can lag. Rerun the verifier with more
  retries. If it is still stale after a few minutes, confirm the publish push
  landed with `git ls-remote https://github.com/prophetzopu/prophetzopu.github.io.git master`.
- **Old game bundle still served:** the old file is still in `public/<slug>/`.
  Remove the stale hashed file after updating the page's script `src`, rebuild,
  then publish.
- **Game buttons/overlays look unstyled live but fine locally:** Astro scoped
  the page's inline `<style>` block, so runtime-injected elements (`innerHTML`,
  `createElement`, overlay markup, level select, dialogue buttons) never match
  the `[data-astro-cid-…]` selectors. Change the standalone page's block to
  `<style is:global>` (or `is:inline`), rebuild, and republish. Confirm by
  checking the built HTML has no `data-astro-cid-…` on the game page and the
  built CSS contains plain `button{…}` rules instead of
  `button[data-astro-cid-…]{…}`.
- **Preview only:** use `npm run dev` or `npm run preview`; do not publish to
  show someone a draft.

## Related workflows

Publishing an external web project (game, standalone app) also needs the asset
copy and page scaffolding steps in `AGENTS.md` → "Publishing external web
projects". Do those first, add a log entry with the `log-entry` skill, then run
this publish workflow. If you publish a game at `/my-game/`, verify both
`/log/my-game/` and `/my-game/`. Before publishing, confirm the standalone page
uses `<style is:global>` (or `is:inline`); preflight will fail otherwise when the
page also builds DOM at runtime.
