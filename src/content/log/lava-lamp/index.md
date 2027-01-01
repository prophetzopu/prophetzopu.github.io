---
title: Lava Lamp
date: 2026-12-19
updated: 2026-12-31
summary: A fullscreen 2D and 3D lava lamp built as a self-contained single-page HTML application.
type: tool
tags:
  - threejs
  - canvas
  - tool
---

I built Magma Lumina, a fullscreen 2D and 3D lava lamp designed to run as a single-page HTML application. The core loop is pure ambient visual relaxation—watching simulated blobs of fluid merge, stretch, and float upward within a glowing glass column.

## Features & Technical Choices

- **Fullscreen 2D+3D Hybrid:** Combines canvas-based rendering with Three.js elements to achieve a convincing glowing liquid effect inside a simulated cylindrical housing.
- **Single-Page Distribution:** Everything compiles down to a single self-contained `dist/index.html` file with bundled assets and scripts via esbuild.
- **Lightweight Architecture:** No heavy backend requirements; it runs entirely client-side in the browser.

[Play Lava Lamp →](/lava-lamp)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@ea191f4 -->
### site-latest (ea191f4, 2026-12-31)
- ea191f4 fix: [lava-lamp] Add different customizable background scenes like a desk... (#1)
- ca90a1b feat(feedback): add App Check recaptcha-key to feedback-widget
- 4595881 ci: harden dispatch-feedback-status workflow (F-07)
- eb00a0b chore: untrack dist build outputs and add pull_request CI
- 2a4cc17 ci: add dispatch-feedback-status workflow
- 6822ad7 chore: commit pending local build and workspace updates
- 944980f fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 965b22f feat: wire cross-project feedback widget and live debug telemetry (lava-lamp)


<!-- release-note:site-latest@ca90a1b -->
### site-latest (ca90a1b, 2026-12-29)
- ca90a1b feat(feedback): add App Check recaptcha-key to feedback-widget
- 4595881 ci: harden dispatch-feedback-status workflow (F-07)
- eb00a0b chore: untrack dist build outputs and add pull_request CI
- 2a4cc17 ci: add dispatch-feedback-status workflow
- 6822ad7 chore: commit pending local build and workspace updates
- 944980f fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 965b22f feat: wire cross-project feedback widget and live debug telemetry (lava-lamp)
- 2b7c531 feat: wire cross-project feedback widget (lava-lamp)


<!-- release-note:site-latest@4595881 -->
### site-latest (4595881, 2026-12-29)
- 4595881 ci: harden dispatch-feedback-status workflow (F-07)
- eb00a0b chore: untrack dist build outputs and add pull_request CI
- 2a4cc17 ci: add dispatch-feedback-status workflow
- 6822ad7 chore: commit pending local build and workspace updates
- 944980f fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 965b22f feat: wire cross-project feedback widget and live debug telemetry (lava-lamp)
- 2b7c531 feat: wire cross-project feedback widget (lava-lamp)
- 1796842 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@eb00a0b -->
### site-latest (eb00a0b, 2026-12-29)
- eb00a0b chore: untrack dist build outputs and add pull_request CI
- 2a4cc17 ci: add dispatch-feedback-status workflow
- 6822ad7 chore: commit pending local build and workspace updates
- 944980f fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 965b22f feat: wire cross-project feedback widget and live debug telemetry (lava-lamp)
- 2b7c531 feat: wire cross-project feedback widget (lava-lamp)
- 1796842 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d2e30e9 feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@2a4cc17 -->
### site-latest (2a4cc17, 2026-12-29)
- 2a4cc17 ci: add dispatch-feedback-status workflow
- 6822ad7 chore: commit pending local build and workspace updates
- 944980f fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 965b22f feat: wire cross-project feedback widget and live debug telemetry (lava-lamp)
- 2b7c531 feat: wire cross-project feedback widget (lava-lamp)
- 1796842 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d2e30e9 feat(ios): add bespoke app icon (public/icon.svg)
- eca3e66 chore: add .antigravityignore


<!-- release-note:site-latest@6822ad7 -->
### site-latest (6822ad7, 2026-12-29)
- 6822ad7 chore: commit pending local build and workspace updates
- 944980f fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 965b22f feat: wire cross-project feedback widget and live debug telemetry (lava-lamp)
- 2b7c531 feat: wire cross-project feedback widget (lava-lamp)
- 1796842 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d2e30e9 feat(ios): add bespoke app icon (public/icon.svg)
- eca3e66 chore: add .antigravityignore
- 3497f76 fix(render): project Lumina orbs in 3D space so they rotate with the lamp


<!-- release-note:site-latest@944980f -->
### site-latest (944980f, 2026-12-28)
- 944980f fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 965b22f feat: wire cross-project feedback widget and live debug telemetry (lava-lamp)
- 2b7c531 feat: wire cross-project feedback widget (lava-lamp)
- 1796842 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d2e30e9 feat(ios): add bespoke app icon (public/icon.svg)
- eca3e66 chore: add .antigravityignore
- 3497f76 fix(render): project Lumina orbs in 3D space so they rotate with the lamp
- 2d68dcb fix: repair UTF-8 mojibake, strip BOMs/CRLF, and harden text rendering


<!-- release-note:site-latest@1796842 -->
### site-latest (1796842, 2026-12-21)
- 1796842 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d2e30e9 feat(ios): add bespoke app icon (public/icon.svg)
- eca3e66 chore: add .antigravityignore
- 3497f76 fix(render): project Lumina orbs in 3D space so they rotate with the lamp
- 2d68dcb fix: repair UTF-8 mojibake, strip BOMs/CRLF, and harden text rendering
- 48c6405 Add configurable frame rate limit (default 30 FPS)
- 85d6e56 fix: timer/reminder/shortcut bugs, sim stability; perf: adaptive resolution, shader and upload optimizations
- 8fd3a72 fix(render): eliminate base SDF overstep clipping and add zoom/pan controls


<!-- release-note:site-latest@d2e30e9 -->
### site-latest (d2e30e9, 2026-12-21)
- d2e30e9 feat(ios): add bespoke app icon (public/icon.svg)
- eca3e66 chore: add .antigravityignore
- 3497f76 fix(render): project Lumina orbs in 3D space so they rotate with the lamp
- 2d68dcb fix: repair UTF-8 mojibake, strip BOMs/CRLF, and harden text rendering
- 48c6405 Add configurable frame rate limit (default 30 FPS)
- 85d6e56 fix: timer/reminder/shortcut bugs, sim stability; perf: adaptive resolution, shader and upload optimizations
- 8fd3a72 fix(render): eliminate base SDF overstep clipping and add zoom/pan controls
- 4dc2f0e fix(render): antialias wax silhouettes and 2D/globe edges


<!-- release-note:site-latest@eca3e66 -->
### site-latest (eca3e66, 2026-12-21)
- eca3e66 chore: add .antigravityignore
- 3497f76 fix(render): project Lumina orbs in 3D space so they rotate with the lamp
- 2d68dcb fix: repair UTF-8 mojibake, strip BOMs/CRLF, and harden text rendering
- 48c6405 Add configurable frame rate limit (default 30 FPS)
- 85d6e56 fix: timer/reminder/shortcut bugs, sim stability; perf: adaptive resolution, shader and upload optimizations
- 8fd3a72 fix(render): eliminate base SDF overstep clipping and add zoom/pan controls
- 4dc2f0e fix(render): antialias wax silhouettes and 2D/globe edges
- 29906c3 Increase raymarch far-clip distance to prevent top/bottom clipping


<!-- release-note:site-latest@3497f76 -->
### site-latest (3497f76, 2026-12-20)
- 3497f76 fix(render): project Lumina orbs in 3D space so they rotate with the lamp
- 2d68dcb fix: repair UTF-8 mojibake, strip BOMs/CRLF, and harden text rendering
- 48c6405 Add configurable frame rate limit (default 30 FPS)
- 85d6e56 fix: timer/reminder/shortcut bugs, sim stability; perf: adaptive resolution, shader and upload optimizations
- 8fd3a72 fix(render): eliminate base SDF overstep clipping and add zoom/pan controls
- 4dc2f0e fix(render): antialias wax silhouettes and 2D/globe edges
- 29906c3 Increase raymarch far-clip distance to prevent top/bottom clipping
- 82b7728 fix(render): antialias metal hardware and glass silhouettes


<!-- release-note:site-latest@2d68dcb -->
### site-latest (2d68dcb, 2026-12-20)
- 2d68dcb fix: repair UTF-8 mojibake, strip BOMs/CRLF, and harden text rendering
- 48c6405 Add configurable frame rate limit (default 30 FPS)
- 85d6e56 fix: timer/reminder/shortcut bugs, sim stability; perf: adaptive resolution, shader and upload optimizations
- 8fd3a72 fix(render): eliminate base SDF overstep clipping and add zoom/pan controls
- 4dc2f0e fix(render): antialias wax silhouettes and 2D/globe edges
- 29906c3 Increase raymarch far-clip distance to prevent top/bottom clipping
- 82b7728 fix(render): antialias metal hardware and glass silhouettes
- 6acaf69 feat: rework Magma Lumina into Ambient Focus & Discovery Companion (M0-M4)


<!-- release-note:site-latest@48c6405 -->
### site-latest (48c6405, 2026-12-20)
- 48c6405 Add configurable frame rate limit (default 30 FPS)
- 85d6e56 fix: timer/reminder/shortcut bugs, sim stability; perf: adaptive resolution, shader and upload optimizations
- 8fd3a72 fix(render): eliminate base SDF overstep clipping and add zoom/pan controls
- 4dc2f0e fix(render): antialias wax silhouettes and 2D/globe edges
- 29906c3 Increase raymarch far-clip distance to prevent top/bottom clipping
- 82b7728 fix(render): antialias metal hardware and glass silhouettes
- 6acaf69 feat: rework Magma Lumina into Ambient Focus & Discovery Companion (M0-M4)
- 400fb56 Add PWA manifest and improve iOS fullscreen fallback


<!-- release-note:site-latest@85d6e56 -->
### site-latest (85d6e56, 2026-12-20)
- 85d6e56 fix: timer/reminder/shortcut bugs, sim stability; perf: adaptive resolution, shader and upload optimizations
- 8fd3a72 fix(render): eliminate base SDF overstep clipping and add zoom/pan controls
- 4dc2f0e fix(render): antialias wax silhouettes and 2D/globe edges
- 29906c3 Increase raymarch far-clip distance to prevent top/bottom clipping
- 82b7728 fix(render): antialias metal hardware and glass silhouettes
- 6acaf69 feat: rework Magma Lumina into Ambient Focus & Discovery Companion (M0-M4)
- 400fb56 Add PWA manifest and improve iOS fullscreen fallback
- 05685e6 Fix mobile fullscreen and apply thumb-ergonomic mobile UI


<!-- release-note:site-latest@8fd3a72 -->
### site-latest (8fd3a72, 2026-12-19)
- 8fd3a72 fix(render): eliminate base SDF overstep clipping and add zoom/pan controls
- 4dc2f0e fix(render): antialias wax silhouettes and 2D/globe edges
- 29906c3 Increase raymarch far-clip distance to prevent top/bottom clipping
- 82b7728 fix(render): antialias metal hardware and glass silhouettes
- 6acaf69 feat: rework Magma Lumina into Ambient Focus & Discovery Companion (M0-M4)
- 400fb56 Add PWA manifest and improve iOS fullscreen fallback
- 05685e6 Fix mobile fullscreen and apply thumb-ergonomic mobile UI


<!-- release-note:site-latest@4dc2f0e -->
### site-latest (4dc2f0e, 2026-12-19)
- 4dc2f0e fix(render): antialias wax silhouettes and 2D/globe edges
- 29906c3 Increase raymarch far-clip distance to prevent top/bottom clipping
- 82b7728 fix(render): antialias metal hardware and glass silhouettes
- 6acaf69 feat: rework Magma Lumina into Ambient Focus & Discovery Companion (M0-M4)
- 400fb56 Add PWA manifest and improve iOS fullscreen fallback
- 05685e6 Fix mobile fullscreen and apply thumb-ergonomic mobile UI


<!-- release-note:site-latest@29906c3 -->
### site-latest (29906c3, 2026-12-19)
- 29906c3 Increase raymarch far-clip distance to prevent top/bottom clipping
- 82b7728 fix(render): antialias metal hardware and glass silhouettes
- 6acaf69 feat: rework Magma Lumina into Ambient Focus & Discovery Companion (M0-M4)
- 400fb56 Add PWA manifest and improve iOS fullscreen fallback
- 05685e6 Fix mobile fullscreen and apply thumb-ergonomic mobile UI


<!-- release-note:site-latest@82b7728 -->
### site-latest (82b7728, 2026-12-19)
- 82b7728 fix(render): antialias metal hardware and glass silhouettes
- 6acaf69 feat: rework Magma Lumina into Ambient Focus & Discovery Companion (M0-M4)
- 400fb56 Add PWA manifest and improve iOS fullscreen fallback
- 05685e6 Fix mobile fullscreen and apply thumb-ergonomic mobile UI


<!-- release-note:site-latest@6acaf69 -->
### site-latest (6acaf69, 2026-12-19)
- 6acaf69 feat: rework Magma Lumina into Ambient Focus & Discovery Companion (M0-M4)
- 400fb56 Add PWA manifest and improve iOS fullscreen fallback
- 05685e6 Fix mobile fullscreen and apply thumb-ergonomic mobile UI


<!-- release-note:site-latest@400fb56 -->
### site-latest (400fb56, 2026-12-19)
- 400fb56 Add PWA manifest and improve iOS fullscreen fallback
- 05685e6 Fix mobile fullscreen and apply thumb-ergonomic mobile UI


<!-- release-note:site-latest@05685e6 -->
### site-latest (05685e6, 2026-12-19)
- 05685e6 Fix mobile fullscreen and apply thumb-ergonomic mobile UI

</details>
