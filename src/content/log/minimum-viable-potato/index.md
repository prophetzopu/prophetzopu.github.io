---
title: Minimum Viable Potato
date: 2026-12-19
updated: 2026-12-29
summary: I built a self-contained single-page HTML game where a potato attempts to escape the fry-er.
type: game
tags:
  - game
  - prototype
  - tool
---

I built Minimum Viable Potato, a single-page HTML game centered around a straightforward premise: escape the fry-er. It is packaged as a completely self-contained `dist/index.html` file, keeping the distribution footprint minimal and easy to embed anywhere.

## Gameplay and Features

- **Core Loop:** Guide the potato out of the hazardous frying zone before time runs out or hazards close in.
- **Single-File Architecture:** The entire application bundles down into a single HTML document, avoiding complex asset loading chains.
- **Bundling & Obfuscation:** Integrated an npm and esbuild build step to bundle and protect the client-side code prior to deployment.

[Play Minimum Viable Potato →](/minimum-viable-potato)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@a0cf8fe -->
### site-latest (a0cf8fe, 2026-12-29)
- a0cf8fe feat(feedback): add App Check recaptcha-key to feedback-widget
- 8c543c3 ci: harden dispatch-feedback-status workflow (F-07)
- f651345 chore: untrack dist build outputs and add pull_request CI
- 9813ad7 ci: add dispatch-feedback-status workflow
- c9e513b chore: commit pending local build and workspace updates
- 808a87a fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 87da4ce feat: wire cross-project feedback widget and live debug telemetry (minimum-viable-potato)
- 1ac01d9 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@8c543c3 -->
### site-latest (8c543c3, 2026-12-29)
- 8c543c3 ci: harden dispatch-feedback-status workflow (F-07)
- f651345 chore: untrack dist build outputs and add pull_request CI
- 9813ad7 ci: add dispatch-feedback-status workflow
- c9e513b chore: commit pending local build and workspace updates
- 808a87a fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 87da4ce feat: wire cross-project feedback widget and live debug telemetry (minimum-viable-potato)
- 1ac01d9 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 72b8886 feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@f651345 -->
### site-latest (f651345, 2026-12-29)
- f651345 chore: untrack dist build outputs and add pull_request CI
- 9813ad7 ci: add dispatch-feedback-status workflow
- c9e513b chore: commit pending local build and workspace updates
- 808a87a fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 87da4ce feat: wire cross-project feedback widget and live debug telemetry (minimum-viable-potato)
- 1ac01d9 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 72b8886 feat(ios): add bespoke app icon (public/icon.svg)
- b9ee107 chore: add .antigravityignore


<!-- release-note:site-latest@9813ad7 -->
### site-latest (9813ad7, 2026-12-29)
- 9813ad7 ci: add dispatch-feedback-status workflow
- c9e513b chore: commit pending local build and workspace updates
- 808a87a fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 87da4ce feat: wire cross-project feedback widget and live debug telemetry (minimum-viable-potato)
- 1ac01d9 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 72b8886 feat(ios): add bespoke app icon (public/icon.svg)
- b9ee107 chore: add .antigravityignore
- e24dc04 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@c9e513b -->
### site-latest (c9e513b, 2026-12-29)
- c9e513b chore: commit pending local build and workspace updates
- 808a87a fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 87da4ce feat: wire cross-project feedback widget and live debug telemetry (minimum-viable-potato)
- 1ac01d9 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 72b8886 feat(ios): add bespoke app icon (public/icon.svg)
- b9ee107 chore: add .antigravityignore
- e24dc04 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@808a87a -->
### site-latest (808a87a, 2026-12-28)
- 808a87a fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 87da4ce feat: wire cross-project feedback widget and live debug telemetry (minimum-viable-potato)
- 1ac01d9 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 72b8886 feat(ios): add bespoke app icon (public/icon.svg)
- b9ee107 chore: add .antigravityignore
- e24dc04 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@87da4ce -->
### site-latest (87da4ce, 2026-12-28)
- 87da4ce feat: wire cross-project feedback widget and live debug telemetry (minimum-viable-potato)
- 1ac01d9 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 72b8886 feat(ios): add bespoke app icon (public/icon.svg)
- b9ee107 chore: add .antigravityignore
- e24dc04 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@1ac01d9 -->
### site-latest (1ac01d9, 2026-12-21)
- 1ac01d9 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 72b8886 feat(ios): add bespoke app icon (public/icon.svg)
- b9ee107 chore: add .antigravityignore
- e24dc04 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@72b8886 -->
### site-latest (72b8886, 2026-12-21)
- 72b8886 feat(ios): add bespoke app icon (public/icon.svg)
- b9ee107 chore: add .antigravityignore
- e24dc04 chore: strip UTF-8 BOM and normalize LF in .gitignore and README

</details>
