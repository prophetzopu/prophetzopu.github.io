---
title: Procrasti
date: 2026-12-19
updated: 2026-12-29
summary: I built a single-page HTML game about putting things off until later.
type: game
tags:
  - game
  - prototype
  - tool
---

I built Procrasti, a single-page HTML game structured around its own self-referential premise: "I'll Finish The Title Later." It is a lightweight web experience contained entirely within a single distribution file.

## Gameplay and Structure

The project is built as a self-contained single-page HTML application located at `dist/index.html`. Because the entire game runs in a single file without external asset dependencies, it loads instantly and runs directly in the browser. 

Notable technical choices include:

- **Single-File Architecture:** All markup, styling, and game logic are bundled into one HTML document for maximum portability.
- **esbuild Bundling:** I added npm and esbuild bundling to cleanly compile and minify the source code for production.

## Playing the Game

The project integrates directly with my static site deployment pipeline, publishing automatically on every push to main.

[Play Procrasti →](/procrasti)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@fb3bd3a -->
### site-latest (fb3bd3a, 2026-12-29)
- fb3bd3a feat(feedback): add App Check recaptcha-key to feedback-widget
- f26c684 ci: harden dispatch-feedback-status workflow (F-07)
- 50fcce7 chore: untrack dist build outputs and add pull_request CI
- 165fd99 ci: add dispatch-feedback-status workflow
- 6398c3f chore: commit pending local build and workspace updates
- 6364e15 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- b8fc7bd feat: wire cross-project feedback widget and live debug telemetry (procrasti)
- c60a493 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@f26c684 -->
### site-latest (f26c684, 2026-12-29)
- f26c684 ci: harden dispatch-feedback-status workflow (F-07)
- 50fcce7 chore: untrack dist build outputs and add pull_request CI
- 165fd99 ci: add dispatch-feedback-status workflow
- 6398c3f chore: commit pending local build and workspace updates
- 6364e15 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- b8fc7bd feat: wire cross-project feedback widget and live debug telemetry (procrasti)
- c60a493 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- f377c3a feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@50fcce7 -->
### site-latest (50fcce7, 2026-12-29)
- 50fcce7 chore: untrack dist build outputs and add pull_request CI
- 165fd99 ci: add dispatch-feedback-status workflow
- 6398c3f chore: commit pending local build and workspace updates
- 6364e15 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- b8fc7bd feat: wire cross-project feedback widget and live debug telemetry (procrasti)
- c60a493 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- f377c3a feat(ios): add bespoke app icon (public/icon.svg)
- e01f3c0 chore: add .antigravityignore


<!-- release-note:site-latest@165fd99 -->
### site-latest (165fd99, 2026-12-29)
- 165fd99 ci: add dispatch-feedback-status workflow
- 6398c3f chore: commit pending local build and workspace updates
- 6364e15 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- b8fc7bd feat: wire cross-project feedback widget and live debug telemetry (procrasti)
- c60a493 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- f377c3a feat(ios): add bespoke app icon (public/icon.svg)
- e01f3c0 chore: add .antigravityignore
- 75b1788 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@6398c3f -->
### site-latest (6398c3f, 2026-12-29)
- 6398c3f chore: commit pending local build and workspace updates
- 6364e15 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- b8fc7bd feat: wire cross-project feedback widget and live debug telemetry (procrasti)
- c60a493 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- f377c3a feat(ios): add bespoke app icon (public/icon.svg)
- e01f3c0 chore: add .antigravityignore
- 75b1788 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@6364e15 -->
### site-latest (6364e15, 2026-12-28)
- 6364e15 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- b8fc7bd feat: wire cross-project feedback widget and live debug telemetry (procrasti)
- c60a493 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- f377c3a feat(ios): add bespoke app icon (public/icon.svg)
- e01f3c0 chore: add .antigravityignore
- 75b1788 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@b8fc7bd -->
### site-latest (b8fc7bd, 2026-12-28)
- b8fc7bd feat: wire cross-project feedback widget and live debug telemetry (procrasti)
- c60a493 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- f377c3a feat(ios): add bespoke app icon (public/icon.svg)
- e01f3c0 chore: add .antigravityignore
- 75b1788 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@c60a493 -->
### site-latest (c60a493, 2026-12-21)
- c60a493 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- f377c3a feat(ios): add bespoke app icon (public/icon.svg)
- e01f3c0 chore: add .antigravityignore
- 75b1788 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@e01f3c0 -->
### site-latest (e01f3c0, 2026-12-21)
- e01f3c0 chore: add .antigravityignore
- 75b1788 chore: strip UTF-8 BOM and normalize LF in .gitignore and README

</details>
