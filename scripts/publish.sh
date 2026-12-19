#!/usr/bin/env bash
set -euo pipefail

echo "Running preflight..."
node .claude/skills/publish-site/scripts/preflight.mjs

BRANCH="$(git branch --show-current)"
if [ "$BRANCH" != "main" ]; then
  echo "Error: publish.sh expects to run on 'main' (currently on '${BRANCH:-detached}')." >&2
  exit 1
fi

echo "Pushing main (triggers GitHub Actions deploy.yml)..."
git push origin main

echo "Published! GitHub Actions will deploy prophetzopu.github.io from main."
