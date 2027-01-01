---
title: Crooks Hollow — Stealth Prototype
date: 2026-12-28
updated: 2026-12-29
summary: I built Crooks Hollow, a stealth-focused prototype where I implemented core mechanics using Phaser and TypeScript.
type: game
tags:
  - stealth
  - prototype
  - phaser
  - typescript
---

I built Crooks Hollow as a stealth prototype. The core loop involves navigating a hostile environment while avoiding detection, focusing on tension and environmental interaction.

## Gameplay and Features

The prototype focuses on establishing a mood and testing core mechanics rather than delivering a full feature set.

*   **Stealth Mechanics:** The primary challenge revolves around remaining unseen by patrolling enemies.
*   **Environmental Interaction:** I implemented basic interactions with the environment to aid in evasion.
*   **Live Debug Telemetry:** I integrated a cross-project feedback widget and live debug telemetry to monitor the state of the game during playtesting.

## Technical Choices

I chose a specific stack to rapidly prototype the core gameplay loop.

*   **Framework:** Phaser was used for the game engine due to its suitability for 2D physics and rendering.
*   **Language:** TypeScript was used throughout for type safety and maintainability, even in the early stages of development.
*   **Focus:** The current build prioritizes the feeling of being hunted over complex narrative or combat systems.

[Play Crooks Hollow →](/crooks-hollow)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@aeafbda -->
### site-latest (aeafbda, 2026-12-29)
- aeafbda feat(feedback): add App Check recaptcha-key to feedback-widget
- 8852148 ci: harden dispatch-feedback-status workflow (F-07)
- ab8ed3c chore: untrack dist build outputs and add pull_request CI
- 0d07bfd ci: add dispatch-feedback-status workflow
- 5b42277 chore: commit pending local build and workspace updates
- 6e65db4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- c206392 feat: wire cross-project feedback widget and live debug telemetry (crooks-hollow)


<!-- release-note:site-latest@8852148 -->
### site-latest (8852148, 2026-12-29)
- 8852148 ci: harden dispatch-feedback-status workflow (F-07)
- ab8ed3c chore: untrack dist build outputs and add pull_request CI
- 0d07bfd ci: add dispatch-feedback-status workflow
- 5b42277 chore: commit pending local build and workspace updates
- 6e65db4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- c206392 feat: wire cross-project feedback widget and live debug telemetry (crooks-hollow)


<!-- release-note:site-latest@ab8ed3c -->
### site-latest (ab8ed3c, 2026-12-29)
- ab8ed3c chore: untrack dist build outputs and add pull_request CI
- 0d07bfd ci: add dispatch-feedback-status workflow
- 5b42277 chore: commit pending local build and workspace updates
- 6e65db4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- c206392 feat: wire cross-project feedback widget and live debug telemetry (crooks-hollow)


<!-- release-note:site-latest@0d07bfd -->
### site-latest (0d07bfd, 2026-12-29)
- 0d07bfd ci: add dispatch-feedback-status workflow
- 5b42277 chore: commit pending local build and workspace updates
- 6e65db4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- c206392 feat: wire cross-project feedback widget and live debug telemetry (crooks-hollow)


<!-- release-note:site-latest@5b42277 -->
### site-latest (5b42277, 2026-12-29)
- 5b42277 chore: commit pending local build and workspace updates
- 6e65db4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- c206392 feat: wire cross-project feedback widget and live debug telemetry (crooks-hollow)


<!-- release-note:site-latest@6e65db4 -->
### site-latest (6e65db4, 2026-12-28)
- 6e65db4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- c206392 feat: wire cross-project feedback widget and live debug telemetry (crooks-hollow)

</details>
