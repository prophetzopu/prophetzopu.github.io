#!/usr/bin/env bash
set -euo pipefail

echo "Building..."
npm run build

PUBLISH_DIR=$(mktemp -d)
cleanup() { rm -rf "$PUBLISH_DIR"; }
trap cleanup EXIT

echo "Fetching target repo..."
if git clone --branch master --single-branch "https://github.com/prophetzopu/prophetzopu.github.io.git" "$PUBLISH_DIR" 2>/dev/null; then
    echo "Checked out existing master branch."
else
    echo "master branch not found; creating orphan branch..."
    git clone --single-branch "https://github.com/prophetzopu/prophetzopu.github.io.git" "$PUBLISH_DIR"
    (cd "$PUBLISH_DIR" && git checkout --orphan master && git rm -rf . >/dev/null 2>&1 || true)
fi

echo "Copying build output..."
cp -r dist/. "$PUBLISH_DIR"
touch "$PUBLISH_DIR/.nojekyll"

cd "$PUBLISH_DIR"

git checkout HEAD -- .github 2>/dev/null || true

git add --all

if git diff --cached --quiet; then
    echo "No changes detected; nothing to publish."
    exit 0
fi

git commit -m "Publish $(date -u +'%Y-%m-%d %H:%M:%S UTC')"

echo "Pushing to master..."
git push origin master

echo "Published successfully!"
