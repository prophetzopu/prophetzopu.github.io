---
title: Ironbrute — Prototype
date: 2026-12-28
updated: 2026-12-29
summary: I built Ironbrute, a top-down stealth action game prototype focusing on resource management and environmental interaction.
type: game
tags: [prototype, action, stealth, typescript]
---

I built Ironbrute, a top-down stealth action game prototype. The core loop involves navigating a hostile environment, managing limited resources (like health and stamina), and using environmental interactions to evade detection while progressing through a simple objective structure.

## Gameplay and Features

*   **Top-Down Perspective:** The game utilizes a classic 2D top-down view, focusing on movement and positioning.
*   **Stealth Mechanics:** I implemented a basic detection system where line-of-sight and sound cues determine enemy awareness.
*   **Resource Management:** Players must actively manage health and stamina, which dictates movement speed and ability usage.
*   **Environmental Interaction:** The prototype allows for basic interaction with objects in the scene to create cover or trigger events.

## Technical Choices

*   **Engine/Framework:** I chose a custom implementation using pure TypeScript to keep the scope tight for this prototype.
*   **Rendering:** The game relies on a custom canvas rendering pipeline for drawing sprites and tiles.
*   **State Management:** Game state transitions are handled explicitly within the main game loop to maintain predictability during development.

[Play Ironbrute →](/ironbrute)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@62161fc -->
### site-latest (62161fc, 2026-12-29)
- 62161fc feat(feedback): add App Check recaptcha-key to feedback-widget
- 0828212 ci: harden dispatch-feedback-status workflow (F-07)
- a2bd1b0 chore: remove unused legacy root HTML duplicate
- 172e571 chore: untrack dist build outputs and add pull_request CI
- bb5d519 ci: add dispatch-feedback-status workflow
- 1810d84 chore: commit pending local build and workspace updates
- 1eca5ea fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 31a8976 feat: wire cross-project feedback widget and live debug telemetry (ironbrute)


<!-- release-note:site-latest@0828212 -->
### site-latest (0828212, 2026-12-29)
- 0828212 ci: harden dispatch-feedback-status workflow (F-07)
- a2bd1b0 chore: remove unused legacy root HTML duplicate
- 172e571 chore: untrack dist build outputs and add pull_request CI
- bb5d519 ci: add dispatch-feedback-status workflow
- 1810d84 chore: commit pending local build and workspace updates
- 1eca5ea fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 31a8976 feat: wire cross-project feedback widget and live debug telemetry (ironbrute)


<!-- release-note:site-latest@a2bd1b0 -->
### site-latest (a2bd1b0, 2026-12-29)
- a2bd1b0 chore: remove unused legacy root HTML duplicate
- 172e571 chore: untrack dist build outputs and add pull_request CI
- bb5d519 ci: add dispatch-feedback-status workflow
- 1810d84 chore: commit pending local build and workspace updates
- 1eca5ea fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 31a8976 feat: wire cross-project feedback widget and live debug telemetry (ironbrute)


<!-- release-note:site-latest@172e571 -->
### site-latest (172e571, 2026-12-29)
- 172e571 chore: untrack dist build outputs and add pull_request CI
- bb5d519 ci: add dispatch-feedback-status workflow
- 1810d84 chore: commit pending local build and workspace updates
- 1eca5ea fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 31a8976 feat: wire cross-project feedback widget and live debug telemetry (ironbrute)


<!-- release-note:site-latest@bb5d519 -->
### site-latest (bb5d519, 2026-12-29)
- bb5d519 ci: add dispatch-feedback-status workflow
- 1810d84 chore: commit pending local build and workspace updates
- 1eca5ea fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 31a8976 feat: wire cross-project feedback widget and live debug telemetry (ironbrute)


<!-- release-note:site-latest@1810d84 -->
### site-latest (1810d84, 2026-12-29)
- 1810d84 chore: commit pending local build and workspace updates
- 1eca5ea fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 31a8976 feat: wire cross-project feedback widget and live debug telemetry (ironbrute)


<!-- release-note:site-latest@1eca5ea -->
### site-latest (1eca5ea, 2026-12-28)
- 1eca5ea fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 31a8976 feat: wire cross-project feedback widget and live debug telemetry (ironbrute)

</details>
