---
title: Sports Fluency — Build & Deploy
date: 2026-12-19
updated: 2026-12-29
summary: I built a single-page trivia application focused on sports terminology, concepts, and general sports IQ.
type: reference
topic: Knowledge & Trivia
tags:
  - site
  - tool
  - prototype
---

I built Sports Fluency (originally imported as Sideline IQ) as a self-contained single-page HTML application designed to test and expand knowledge of sports terminology, concepts, and trivia. The core loop revolves around presenting users with focused questions and challenges to build sports literacy across various disciplines.

## Features & Technical Choices

- **Single-Page Architecture:** Built as a standalone HTML app that bundles cleanly into a self-contained `dist/index.html` file.
- **Build Pipeline:** Integrated `esbuild` and npm bundling to process assets and prepare production-ready output.
- **Static Integration:** Published directly into the Slop Garden ecosystem for seamless routing and hosting.

[Play Sports Fluency →](/sports-fluency)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@93a7cf8 -->
### site-latest (93a7cf8, 2026-12-29)
- 93a7cf8 feat(feedback): add App Check recaptcha-key to feedback-widget
- 12c1bb0 ci: harden dispatch-feedback-status workflow (F-07)
- 0c74bf5 chore: untrack dist build outputs and add pull_request CI
- 53564d8 ci: add dispatch-feedback-status workflow
- fe2efb4 chore: commit pending local build and workspace updates
- 2c7db94 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9a48936 feat: wire cross-project feedback widget and live debug telemetry (sports-fluency)
- fd0877f Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@12c1bb0 -->
### site-latest (12c1bb0, 2026-12-29)
- 12c1bb0 ci: harden dispatch-feedback-status workflow (F-07)
- 0c74bf5 chore: untrack dist build outputs and add pull_request CI
- 53564d8 ci: add dispatch-feedback-status workflow
- fe2efb4 chore: commit pending local build and workspace updates
- 2c7db94 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9a48936 feat: wire cross-project feedback widget and live debug telemetry (sports-fluency)
- fd0877f Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 7a60a9b feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@0c74bf5 -->
### site-latest (0c74bf5, 2026-12-29)
- 0c74bf5 chore: untrack dist build outputs and add pull_request CI
- 53564d8 ci: add dispatch-feedback-status workflow
- fe2efb4 chore: commit pending local build and workspace updates
- 2c7db94 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9a48936 feat: wire cross-project feedback widget and live debug telemetry (sports-fluency)
- fd0877f Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 7a60a9b feat(ios): add bespoke app icon (public/icon.svg)
- 40325fa chore: add .antigravityignore


<!-- release-note:site-latest@53564d8 -->
### site-latest (53564d8, 2026-12-29)
- 53564d8 ci: add dispatch-feedback-status workflow
- fe2efb4 chore: commit pending local build and workspace updates
- 2c7db94 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9a48936 feat: wire cross-project feedback widget and live debug telemetry (sports-fluency)
- fd0877f Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 7a60a9b feat(ios): add bespoke app icon (public/icon.svg)
- 40325fa chore: add .antigravityignore
- 51c8d61 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@fe2efb4 -->
### site-latest (fe2efb4, 2026-12-29)
- fe2efb4 chore: commit pending local build and workspace updates
- 2c7db94 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9a48936 feat: wire cross-project feedback widget and live debug telemetry (sports-fluency)
- fd0877f Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 7a60a9b feat(ios): add bespoke app icon (public/icon.svg)
- 40325fa chore: add .antigravityignore
- 51c8d61 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@2c7db94 -->
### site-latest (2c7db94, 2026-12-28)
- 2c7db94 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9a48936 feat: wire cross-project feedback widget and live debug telemetry (sports-fluency)
- fd0877f Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 7a60a9b feat(ios): add bespoke app icon (public/icon.svg)
- 40325fa chore: add .antigravityignore
- 51c8d61 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@9a48936 -->
### site-latest (9a48936, 2026-12-28)
- 9a48936 feat: wire cross-project feedback widget and live debug telemetry (sports-fluency)
- fd0877f Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 7a60a9b feat(ios): add bespoke app icon (public/icon.svg)
- 40325fa chore: add .antigravityignore
- 51c8d61 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@fd0877f -->
### site-latest (fd0877f, 2026-12-21)
- fd0877f Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 7a60a9b feat(ios): add bespoke app icon (public/icon.svg)
- 40325fa chore: add .antigravityignore
- 51c8d61 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@7a60a9b -->
### site-latest (7a60a9b, 2026-12-21)
- 7a60a9b feat(ios): add bespoke app icon (public/icon.svg)
- 40325fa chore: add .antigravityignore
- 51c8d61 chore: strip UTF-8 BOM and normalize LF in .gitignore and README


<!-- release-note:site-latest@40325fa -->
### site-latest (40325fa, 2026-12-21)
- 40325fa chore: add .antigravityignore
- 51c8d61 chore: strip UTF-8 BOM and normalize LF in .gitignore and README

</details>
