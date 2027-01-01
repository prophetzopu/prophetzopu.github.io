---
title: Ink Sled — Build & Deploy
date: 2026-12-19
updated: 2026-12-29
summary: I built Ink Sled as a single-page HTML draw-and-ride game packaged with esbuild.
type: game
tags:
  - game
  - canvas
  - prototype
---

Ink Sled is a single-page HTML game built around a simple core loop: draw your path and ride it. The entire project compiles down to a self-contained `dist/index.html` file, making it trivial to embed and ship as a standalone static artifact.

## Gameplay and Features

- **Draw & Ride Mechanics:** Players draw custom terrain vectors directly onto the canvas, then pilot a sled along their freshly created lines.
- **Single-Page Architecture:** Zero external asset dependencies or complex routing requirements at runtime; the whole experience lives in one self-contained HTML payload.

## Technical Choices

- **esbuild Bundling:** I added npm and esbuild bundling to cleanly compile and bundle the source assets for distribution.
- **Static Pipeline:** The build output integrates directly with automated deployment flows, publishing straight to the site structure.

[Play Ink Sled →](/ink-sled)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@4c5c809 -->
### site-latest (4c5c809, 2026-12-29)
- 4c5c809 feat(feedback): add App Check recaptcha-key to feedback-widget
- 9e8960b ci: harden dispatch-feedback-status workflow (F-07)
- 704ea9a chore: untrack dist build outputs and add pull_request CI
- f92ef33 ci: add dispatch-feedback-status workflow
- 26fff66 chore: commit pending local build and workspace updates
- 3269cab fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- f056a85 feat: wire cross-project feedback widget and live debug telemetry (ink-sled)
- 8c1417a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@9e8960b -->
### site-latest (9e8960b, 2026-12-29)
- 9e8960b ci: harden dispatch-feedback-status workflow (F-07)
- 704ea9a chore: untrack dist build outputs and add pull_request CI
- f92ef33 ci: add dispatch-feedback-status workflow
- 26fff66 chore: commit pending local build and workspace updates
- 3269cab fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- f056a85 feat: wire cross-project feedback widget and live debug telemetry (ink-sled)
- 8c1417a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 59790d5 feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@704ea9a -->
### site-latest (704ea9a, 2026-12-29)
- 704ea9a chore: untrack dist build outputs and add pull_request CI
- f92ef33 ci: add dispatch-feedback-status workflow
- 26fff66 chore: commit pending local build and workspace updates
- 3269cab fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- f056a85 feat: wire cross-project feedback widget and live debug telemetry (ink-sled)
- 8c1417a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 59790d5 feat(ios): add bespoke app icon (public/icon.svg)
- c4be88b chore: add .antigravityignore


<!-- release-note:site-latest@f92ef33 -->
### site-latest (f92ef33, 2026-12-29)
- f92ef33 ci: add dispatch-feedback-status workflow
- 26fff66 chore: commit pending local build and workspace updates
- 3269cab fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- f056a85 feat: wire cross-project feedback widget and live debug telemetry (ink-sled)
- 8c1417a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 59790d5 feat(ios): add bespoke app icon (public/icon.svg)
- c4be88b chore: add .antigravityignore
- 71cd87a chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@26fff66 -->
### site-latest (26fff66, 2026-12-29)
- 26fff66 chore: commit pending local build and workspace updates
- 3269cab fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- f056a85 feat: wire cross-project feedback widget and live debug telemetry (ink-sled)
- 8c1417a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 59790d5 feat(ios): add bespoke app icon (public/icon.svg)
- c4be88b chore: add .antigravityignore
- 71cd87a chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@3269cab -->
### site-latest (3269cab, 2026-12-28)
- 3269cab fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- f056a85 feat: wire cross-project feedback widget and live debug telemetry (ink-sled)
- 8c1417a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 59790d5 feat(ios): add bespoke app icon (public/icon.svg)
- c4be88b chore: add .antigravityignore
- 71cd87a chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@c4be88b -->
### site-latest (c4be88b, 2026-12-21)
- c4be88b chore: add .antigravityignore
- 71cd87a chore: strip UTF-8 BOM and normalize LF in .gitignore and README

</details>
