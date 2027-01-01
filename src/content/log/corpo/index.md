---
title: Corpo — Build & Deploy
date: 2026-12-15
updated: 2026-12-29
summary: I built Corpo to explore tactical stealth mechanics and fast iteration loops.
type: game
tags:
  - game
  - stealth
  - typescript
  - prototype
versionOf: bizcorp
---

I built Corpo as a tactical stealth prototype focusing on line-of-sight mechanics, quiet movement, and quick, responsive input loops. The core objective is simple: infiltrate secure facilities, evade corporate guards, and extract data without triggering alarms. 

The gameplay loop is built around risk management. Making noise alerts nearby patrols, forcing you to utilize cover, time your movements, and adapt on the fly when things go wrong.

### Key Features

* Grid-based movement with smooth interpolation for precise positioning
* Dynamic line-of-sight and cone-of-vision rendering for enemy guards
* Real-time audio-visual alert states ranging from suspicion to full lockdown

### Technical Choices

* Built entirely in TypeScript for strict state management and predictable behavior
* Custom canvas renderer optimized for clean 2D projection and fast redraws
* Modular component architecture separating input handling, pathfinding, and rendering logic

[Play Corpo →](/corpo)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@8aa90c9 -->
### site-latest (8aa90c9, 2026-12-29)
- 8aa90c9 feat(feedback): add App Check recaptcha-key to feedback-widget
- ff2619f ci: harden dispatch-feedback-status workflow (F-07)
- 951b7a1 ci: add pull_request build check workflow
- 4a615b8 ci: add dispatch-feedback-status workflow
- d54a7a8 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 32d511f feat: wire cross-project feedback widget and live debug telemetry (corpo)
- 8de9420 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@ff2619f -->
### site-latest (ff2619f, 2026-12-29)
- ff2619f ci: harden dispatch-feedback-status workflow (F-07)
- 951b7a1 ci: add pull_request build check workflow
- 4a615b8 ci: add dispatch-feedback-status workflow
- d54a7a8 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 32d511f feat: wire cross-project feedback widget and live debug telemetry (corpo)
- 8de9420 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@951b7a1 -->
### site-latest (951b7a1, 2026-12-29)
- 951b7a1 ci: add pull_request build check workflow
- 4a615b8 ci: add dispatch-feedback-status workflow
- d54a7a8 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 32d511f feat: wire cross-project feedback widget and live debug telemetry (corpo)
- 8de9420 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@4a615b8 -->
### site-latest (4a615b8, 2026-12-29)
- 4a615b8 ci: add dispatch-feedback-status workflow
- d54a7a8 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 32d511f feat: wire cross-project feedback widget and live debug telemetry (corpo)
- 8de9420 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@d54a7a8 -->
### site-latest (d54a7a8, 2026-12-28)
- d54a7a8 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 32d511f feat: wire cross-project feedback widget and live debug telemetry (corpo)
- 8de9420 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@8de9420 -->
### site-latest (8de9420, 2026-12-21)
- 8de9420 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@bc3d5d5 -->
### site-latest (bc3d5d5, 2026-12-21)
- bc3d5d5 feat(ios): add bespoke app icon (public/icon.svg)
- d276d28 ci: standardize on main with rolling site-latest release workflow [skip ci]

<!-- release-note:v2026.12.16-1e1dcff -->
### v2026.12.16-1e1dcff (2026-12-16)
- 1e1dcff ci: grant contents:write permission to release workflow

</details>
