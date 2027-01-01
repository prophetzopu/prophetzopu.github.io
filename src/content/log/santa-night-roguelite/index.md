---
title: Santa Night Roguelite
date: 2026-12-19
updated: 2026-12-29
summary: A campy single-page HTML roguelite where you play as Santa delivering chaos instead of cheer.
type: game
tags:
  - game
  - game-dev
  - prototype
---

I built *Santa Night Roguelite* (originally developed under the working title *Silent Night, Loud Sleigh*), a campy single-page HTML game structured around a chaotic holiday core loop. Instead of quietly dropping presents down chimneys, you're managing the noise and momentum of a much louder sleigh run.

The entire project compiles down to a self-contained single-page HTML application packaged inside `dist/index.html`. 

Notable technical choices and features include:
- **Single-page distribution:** Zero external asset loading dependencies at runtime, keeping the build entirely self-contained.
- **Lightweight bundling:** Uses an npm and esbuild pipeline to bundle and optimize the application source before deployment.

[Play Santa Night Roguelite →](/santa-night-roguelite)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@1942870 -->
### site-latest (1942870, 2026-12-29)
- 1942870 feat(feedback): add App Check recaptcha-key to feedback-widget
- be6a526 ci: harden dispatch-feedback-status workflow (F-07)
- 448c7a1 chore: untrack dist build outputs and add pull_request CI
- 8d897ab ci: add dispatch-feedback-status workflow
- 921db0b chore: commit pending local build and workspace updates
- e5f24b9 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- d493021 feat: wire cross-project feedback widget and live debug telemetry (santa-night-roguelite)
- 2425578 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@be6a526 -->
### site-latest (be6a526, 2026-12-29)
- be6a526 ci: harden dispatch-feedback-status workflow (F-07)
- 448c7a1 chore: untrack dist build outputs and add pull_request CI
- 8d897ab ci: add dispatch-feedback-status workflow
- 921db0b chore: commit pending local build and workspace updates
- e5f24b9 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- d493021 feat: wire cross-project feedback widget and live debug telemetry (santa-night-roguelite)
- 2425578 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 97b7300 feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@448c7a1 -->
### site-latest (448c7a1, 2026-12-29)
- 448c7a1 chore: untrack dist build outputs and add pull_request CI
- 8d897ab ci: add dispatch-feedback-status workflow
- 921db0b chore: commit pending local build and workspace updates
- e5f24b9 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- d493021 feat: wire cross-project feedback widget and live debug telemetry (santa-night-roguelite)
- 2425578 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 97b7300 feat(ios): add bespoke app icon (public/icon.svg)
- 9739db5 chore: add .antigravityignore


<!-- release-note:site-latest@8d897ab -->
### site-latest (8d897ab, 2026-12-29)
- 8d897ab ci: add dispatch-feedback-status workflow
- 921db0b chore: commit pending local build and workspace updates
- e5f24b9 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- d493021 feat: wire cross-project feedback widget and live debug telemetry (santa-night-roguelite)
- 2425578 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 97b7300 feat(ios): add bespoke app icon (public/icon.svg)
- 9739db5 chore: add .antigravityignore
- e96b505 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@921db0b -->
### site-latest (921db0b, 2026-12-29)
- 921db0b chore: commit pending local build and workspace updates
- e5f24b9 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- d493021 feat: wire cross-project feedback widget and live debug telemetry (santa-night-roguelite)
- 2425578 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 97b7300 feat(ios): add bespoke app icon (public/icon.svg)
- 9739db5 chore: add .antigravityignore
- e96b505 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@e5f24b9 -->
### site-latest (e5f24b9, 2026-12-28)
- e5f24b9 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- d493021 feat: wire cross-project feedback widget and live debug telemetry (santa-night-roguelite)
- 2425578 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 97b7300 feat(ios): add bespoke app icon (public/icon.svg)
- 9739db5 chore: add .antigravityignore
- e96b505 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@2425578 -->
### site-latest (2425578, 2026-12-21)
- 2425578 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 97b7300 feat(ios): add bespoke app icon (public/icon.svg)
- 9739db5 chore: add .antigravityignore
- e96b505 chore: strip UTF-8 BOM and normalize LF in .gitignore and README

</details>
