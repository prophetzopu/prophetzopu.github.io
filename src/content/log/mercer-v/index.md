---
title: Mercer V
date: 2026-12-19
updated: 2026-12-29
summary: I built a prototype 3D look-dev rig and GLB loader called Mercer V for inspecting assets under blacklight conditions.
type: tool
tags:
  - threejs
  - prototype
  - tool
---

I built Mercer V as a prototype 3D look-dev rig and GLB loader. The core purpose of the tool is to provide a self-contained environment for inspecting 3D assets under specialized blacklight conditions. 

The application is bundled using npm and esbuild, outputting a single-page HTML application designed for fast, self-contained execution.

## Notable Technical Choices

- **GLB Loader:** Integrated directly into the single-page application for instant drag-and-drop or programmatic asset inspection.
- **Blacklight Host:** Tailored rendering pipeline and lighting rig designed to evaluate textures and geometry under high-contrast ultraviolet aesthetics.
- **Single-File Distribution:** Bundled cleanly via esbuild into `dist/index.html` for effortless deployment and zero external runtime dependencies.

[Play Mercer V →](/mercer-v)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@351fbf6 -->
### site-latest (351fbf6, 2026-12-29)
- 351fbf6 feat(feedback): add App Check recaptcha-key to feedback-widget
- a041d7a ci: harden dispatch-feedback-status workflow (F-07)
- 296ce21 chore: untrack dist build outputs and add pull_request CI
- 20ce6ba ci: add dispatch-feedback-status workflow
- f7b41b2 chore: commit pending local build and workspace updates
- 9b8c0d2 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 1f716c9 feat: wire cross-project feedback widget and live debug telemetry (mercer-v)
- 890fa47 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@a041d7a -->
### site-latest (a041d7a, 2026-12-29)
- a041d7a ci: harden dispatch-feedback-status workflow (F-07)
- 296ce21 chore: untrack dist build outputs and add pull_request CI
- 20ce6ba ci: add dispatch-feedback-status workflow
- f7b41b2 chore: commit pending local build and workspace updates
- 9b8c0d2 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 1f716c9 feat: wire cross-project feedback widget and live debug telemetry (mercer-v)
- 890fa47 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 0f2fef5 feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@296ce21 -->
### site-latest (296ce21, 2026-12-29)
- 296ce21 chore: untrack dist build outputs and add pull_request CI
- 20ce6ba ci: add dispatch-feedback-status workflow
- f7b41b2 chore: commit pending local build and workspace updates
- 9b8c0d2 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 1f716c9 feat: wire cross-project feedback widget and live debug telemetry (mercer-v)
- 890fa47 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 0f2fef5 feat(ios): add bespoke app icon (public/icon.svg)
- ac79d95 chore: add .antigravityignore


<!-- release-note:site-latest@20ce6ba -->
### site-latest (20ce6ba, 2026-12-29)
- 20ce6ba ci: add dispatch-feedback-status workflow
- f7b41b2 chore: commit pending local build and workspace updates
- 9b8c0d2 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 1f716c9 feat: wire cross-project feedback widget and live debug telemetry (mercer-v)
- 890fa47 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 0f2fef5 feat(ios): add bespoke app icon (public/icon.svg)
- ac79d95 chore: add .antigravityignore
- ad9d946 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@f7b41b2 -->
### site-latest (f7b41b2, 2026-12-29)
- f7b41b2 chore: commit pending local build and workspace updates
- 9b8c0d2 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 1f716c9 feat: wire cross-project feedback widget and live debug telemetry (mercer-v)
- 890fa47 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 0f2fef5 feat(ios): add bespoke app icon (public/icon.svg)
- ac79d95 chore: add .antigravityignore
- ad9d946 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@9b8c0d2 -->
### site-latest (9b8c0d2, 2026-12-28)
- 9b8c0d2 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 1f716c9 feat: wire cross-project feedback widget and live debug telemetry (mercer-v)
- 890fa47 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 0f2fef5 feat(ios): add bespoke app icon (public/icon.svg)
- ac79d95 chore: add .antigravityignore
- ad9d946 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@890fa47 -->
### site-latest (890fa47, 2026-12-21)
- 890fa47 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 0f2fef5 feat(ios): add bespoke app icon (public/icon.svg)
- ac79d95 chore: add .antigravityignore
- ad9d946 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@ac79d95 -->
### site-latest (ac79d95, 2026-12-21)
- ac79d95 chore: add .antigravityignore
- ad9d946 chore: strip UTF-8 BOM and normalize LF in .gitignore and README

</details>
