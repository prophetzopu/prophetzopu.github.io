---
title: Neon Claw 3d — Initial Build
date: 2026-12-27
updated: 2026-12-30
summary: I built Neon Claw 3D, a prototype focusing on stealth and action mechanics.
type: game
tags: [game, game-dev, threejs, prototype]
---

I built Neon Claw 3D, a prototype that focuses on a core loop of stealth and action within a 3D environment. The goal was to establish the foundational movement and interaction mechanics before expanding the content.

## Core Mechanics

The game currently implements a basic stealth system where player visibility is determined by proximity to light sources.

*   **Player Movement:** Basic first-person controls are functional.
*   **Stealth System:** A simple line-of-sight check determines if the player is visible to environmental entities.
*   **Action Elements:** Placeholder interactions are in place to test collision and state changes.

## Technical Choices

I chose Three.js for the rendering pipeline to handle the 3D space efficiently.

*   **Rendering:** Utilizing Three.js for the core 3D scene setup.
*   **State Management:** Keeping the game logic relatively simple to focus on the core loop implementation.
*   **Input Handling:** Standard keyboard input mapping for movement and actions.

[Play Neon Claw 3d →](/neon-claw-3d)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@4fe8d00 -->
### site-latest (4fe8d00, 2026-12-30)
- 4fe8d00 feat: add neon arcade environment decorations around the claw machine (#2) (#4)
- 124cb2e feat: add custom lighting shaders, Fresnel glass, volumetric glow, and IBL (#1) (#3)
- d34fa74 feat(feedback): add App Check recaptcha-key to feedback-widget
- 59cccf7 ci: harden dispatch-feedback-status workflow (F-07)
- 9a76950 chore: untrack dist build outputs and add pull_request CI
- d453d73 ci: add dispatch-feedback-status workflow
- 21bcd69 chore: commit pending local build and workspace updates
- 4c145da fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes


<!-- release-note:site-latest@124cb2e -->
### site-latest (124cb2e, 2026-12-30)
- 124cb2e feat: add custom lighting shaders, Fresnel glass, volumetric glow, and IBL (#1) (#3)
- d34fa74 feat(feedback): add App Check recaptcha-key to feedback-widget
- 59cccf7 ci: harden dispatch-feedback-status workflow (F-07)
- 9a76950 chore: untrack dist build outputs and add pull_request CI
- d453d73 ci: add dispatch-feedback-status workflow
- 21bcd69 chore: commit pending local build and workspace updates
- 4c145da fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 2ffa624 feat: wire cross-project feedback widget and live debug telemetry (neon-claw-3d)


<!-- release-note:site-latest@d34fa74 -->
### site-latest (d34fa74, 2026-12-29)
- d34fa74 feat(feedback): add App Check recaptcha-key to feedback-widget
- 59cccf7 ci: harden dispatch-feedback-status workflow (F-07)
- 9a76950 chore: untrack dist build outputs and add pull_request CI
- d453d73 ci: add dispatch-feedback-status workflow
- 21bcd69 chore: commit pending local build and workspace updates
- 4c145da fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 2ffa624 feat: wire cross-project feedback widget and live debug telemetry (neon-claw-3d)


<!-- release-note:site-latest@59cccf7 -->
### site-latest (59cccf7, 2026-12-29)
- 59cccf7 ci: harden dispatch-feedback-status workflow (F-07)
- 9a76950 chore: untrack dist build outputs and add pull_request CI
- d453d73 ci: add dispatch-feedback-status workflow
- 21bcd69 chore: commit pending local build and workspace updates
- 4c145da fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 2ffa624 feat: wire cross-project feedback widget and live debug telemetry (neon-claw-3d)


<!-- release-note:site-latest@9a76950 -->
### site-latest (9a76950, 2026-12-29)
- 9a76950 chore: untrack dist build outputs and add pull_request CI
- d453d73 ci: add dispatch-feedback-status workflow
- 21bcd69 chore: commit pending local build and workspace updates
- 4c145da fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 2ffa624 feat: wire cross-project feedback widget and live debug telemetry (neon-claw-3d)


<!-- release-note:site-latest@d453d73 -->
### site-latest (d453d73, 2026-12-29)
- d453d73 ci: add dispatch-feedback-status workflow
- 21bcd69 chore: commit pending local build and workspace updates
- 4c145da fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 2ffa624 feat: wire cross-project feedback widget and live debug telemetry (neon-claw-3d)


<!-- release-note:site-latest@21bcd69 -->
### site-latest (21bcd69, 2026-12-29)
- 21bcd69 chore: commit pending local build and workspace updates
- 4c145da fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 2ffa624 feat: wire cross-project feedback widget and live debug telemetry (neon-claw-3d)


<!-- release-note:site-latest@4c145da -->
### site-latest (4c145da, 2026-12-28)
- 4c145da fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 2ffa624 feat: wire cross-project feedback widget and live debug telemetry (neon-claw-3d)

</details>
