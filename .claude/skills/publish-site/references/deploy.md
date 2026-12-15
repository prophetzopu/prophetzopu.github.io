# Deployment reference

## Target

| Item          | Value                                                          |
| ------------- | -------------------------------------------------------------- |
| Published repo | `https://github.com/prophetzopu/prophetzopu.github.io`          |
| Branch        | `master`                                                       |
| Live URL      | `https://prophetzopu.github.io`                                |
| Build output  | `dist/` (ignored by git)                                       |
| Source remote | none configured in this repo                                  |

The site is a static Astro build. GitHub Pages serves the repository root, with
`.nojekyll` added by `scripts/publish.sh`.

## publish.sh behavior

`scripts/publish.sh` is intentionally simple and destructive inside its
temporary clone only:

```sh
npm run build
git clone --branch master --single-branch <target> "$PUBLISH_DIR"
cp -r dist/. "$PUBLISH_DIR"
touch "$PUBLISH_DIR/.nojekyll"
git add --all
git commit -m "Publish <UTC timestamp>"
git push origin master
```

If the target has no `master` branch, it creates an orphan branch. The temp
directory is removed on exit via a trap. It never touches the source working
tree except for `npm run build` writing `dist/`.

Because it copies the full `dist/` tree, any file removed from `public/` before
the build will also be removed from the published site. Conversely, stale files
left in `public/` keep shipping forever.

## Source commits vs deploys

- Source history is local to this repository.
- A deploy is a separate commit in `prophetzopu/prophetzopu.github.io`.
- The publish script's commit message is timestamp-based, so use the local
  source commit (or the change description) when reporting what shipped.

## Verification

```sh
# Specific pages
node .claude/skills/publish-site/scripts/verify-publish.mjs /log/my-post/ /my-game/

# Different base URL
SITE_URL=https://example.com node .claude/skills/publish-site/scripts/verify-publish.mjs /

# Confirm copy, not just HTTP 200
node .claude/skills/publish-site/scripts/verify-publish.mjs /log/my-post/ --contains "My Post Title"
```

Raw curl fallback:

```sh
curl -sI https://prophetzopu.github.io/log/my-post/ | head -5
```

## When to change the target

Only when the user asks. Changing the repo, branch, custom domain, or base path
requires updating `scripts/publish.sh`, the verifier default, and any
root-relative asset paths in external web projects. Ask before doing it.
