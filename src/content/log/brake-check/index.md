---
title: Brake Check — Prototype Implementation
date: 2026-12-28
updated: 2026-12-29
summary: I built a simple prototype game focused on timing and reaction.
type: game
tags: [game, prototype, action, typescript]
---

I built Brake Check, a small, fast-paced prototype where the core loop is reacting to visual cues to avoid collisions. The goal is to manage a vehicle's movement against an incoming hazard stream.

## Gameplay and Features

The game is built around a simple lane-based avoidance mechanic.

*   **Core Mechanic:** The player controls a vehicle that moves horizontally across a screen, while obstacles move vertically toward the player.
*   **Input:** Simple directional input is used to steer the player character.
*   **Scoring:** The game tracks survival time and successful avoidance maneuvers.
*   **Visual Style:** It uses a minimalist aesthetic suitable for quick, high-intensity sessions.

## Technical Choices

I chose specific technologies to keep the scope tight and focus on the core interaction loop.

*   **Rendering:** I implemented the game logic using the HTML5 Canvas API for direct pixel manipulation.
*   **Language:** TypeScript was used throughout the codebase to enforce type safety during development.
*   **Structure:** The game state management is kept simple, relying on a main game loop that handles updates and rendering sequentially.

[Play Brake Check →](/brake-check)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@abc4b65 -->
### site-latest (abc4b65, 2026-12-29)
- abc4b65 feat(feedback): add App Check recaptcha-key to feedback-widget
- 186b78f ci: harden dispatch-feedback-status workflow (F-07)
- 86d4d1d chore: untrack dist build outputs and add pull_request CI
- b30f43f ci: add dispatch-feedback-status workflow
- 4f96661 chore: commit pending local build and workspace updates
- d21cfb8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 4b0015e feat: wire cross-project feedback widget and live debug telemetry (brake-check)


<!-- release-note:site-latest@186b78f -->
### site-latest (186b78f, 2026-12-29)
- 186b78f ci: harden dispatch-feedback-status workflow (F-07)
- 86d4d1d chore: untrack dist build outputs and add pull_request CI
- b30f43f ci: add dispatch-feedback-status workflow
- 4f96661 chore: commit pending local build and workspace updates
- d21cfb8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 4b0015e feat: wire cross-project feedback widget and live debug telemetry (brake-check)


<!-- release-note:site-latest@86d4d1d -->
### site-latest (86d4d1d, 2026-12-29)
- 86d4d1d chore: untrack dist build outputs and add pull_request CI
- b30f43f ci: add dispatch-feedback-status workflow
- 4f96661 chore: commit pending local build and workspace updates
- d21cfb8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 4b0015e feat: wire cross-project feedback widget and live debug telemetry (brake-check)


<!-- release-note:site-latest@b30f43f -->
### site-latest (b30f43f, 2026-12-29)
- b30f43f ci: add dispatch-feedback-status workflow
- 4f96661 chore: commit pending local build and workspace updates
- d21cfb8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 4b0015e feat: wire cross-project feedback widget and live debug telemetry (brake-check)


<!-- release-note:site-latest@4f96661 -->
### site-latest (4f96661, 2026-12-29)
- 4f96661 chore: commit pending local build and workspace updates
- d21cfb8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 4b0015e feat: wire cross-project feedback widget and live debug telemetry (brake-check)


<!-- release-note:site-latest@d21cfb8 -->
### site-latest (d21cfb8, 2026-12-28)
- d21cfb8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 4b0015e feat: wire cross-project feedback widget and live debug telemetry (brake-check)

</details>
