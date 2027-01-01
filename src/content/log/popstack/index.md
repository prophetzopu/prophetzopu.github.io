---
title: Popstack — A Minimalist Stealth Prototype
date: 2026-12-28
updated: 2026-12-29
summary: I built a minimalist stealth prototype where the core loop involves navigating a grid environment while managing visibility.
type: game
tags:
  - stealth
  - prototype
  - canvas
  - typescript
---

I built Popstack, a minimalist stealth prototype centered around navigating a grid environment. The core loop is simple: move through the map, avoid detection by patrolling guards, and achieve objectives without being seen.

## Gameplay and Features

The game is designed to be a focused test of core mechanics rather than a feature-heavy experience.

*   **Grid-Based Movement:** All movement occurs on a discrete grid, providing predictable physics and collision detection.
*   **Stealth System:** Visibility is determined by line-of-sight checks against patrolling entities.
*   **Minimalist Aesthetic:** The visual style is intentionally sparse, relying on simple shapes and color contrast to convey game state.

## Technical Implementation

I chose specific technologies to keep the scope tight and focus on the core gameplay loop.

*   **Rendering:** I used the HTML Canvas API for rendering all game elements, allowing for direct pixel manipulation and high performance on simple shapes.
*   **Language:** The entire project is written in TypeScript, providing strong typing for the game state and entity management.
*   **Architecture:** The game logic is decoupled from the rendering loop, making it easier to test state transitions independently of visual updates.

[Play Popstack →](/popstack)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@50de3ac -->
### site-latest (50de3ac, 2026-12-29)
- 50de3ac feat(feedback): add App Check recaptcha-key to feedback-widget
- 3fd0b80 ci: harden dispatch-feedback-status workflow (F-07)
- 81d8a06 chore: untrack dist build outputs and add pull_request CI
- a5755b6 ci: add dispatch-feedback-status workflow
- 11630c2 chore: commit pending local build and workspace updates
- 97e4485 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- d05049d feat: wire cross-project feedback widget and live debug telemetry (popstack)


<!-- release-note:site-latest@3fd0b80 -->
### site-latest (3fd0b80, 2026-12-29)
- 3fd0b80 ci: harden dispatch-feedback-status workflow (F-07)
- 81d8a06 chore: untrack dist build outputs and add pull_request CI
- a5755b6 ci: add dispatch-feedback-status workflow
- 11630c2 chore: commit pending local build and workspace updates
- 97e4485 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- d05049d feat: wire cross-project feedback widget and live debug telemetry (popstack)


<!-- release-note:site-latest@81d8a06 -->
### site-latest (81d8a06, 2026-12-29)
- 81d8a06 chore: untrack dist build outputs and add pull_request CI
- a5755b6 ci: add dispatch-feedback-status workflow
- 11630c2 chore: commit pending local build and workspace updates
- 97e4485 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- d05049d feat: wire cross-project feedback widget and live debug telemetry (popstack)


<!-- release-note:site-latest@a5755b6 -->
### site-latest (a5755b6, 2026-12-29)
- a5755b6 ci: add dispatch-feedback-status workflow
- 11630c2 chore: commit pending local build and workspace updates
- 97e4485 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- d05049d feat: wire cross-project feedback widget and live debug telemetry (popstack)


<!-- release-note:site-latest@11630c2 -->
### site-latest (11630c2, 2026-12-29)
- 11630c2 chore: commit pending local build and workspace updates
- 97e4485 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- d05049d feat: wire cross-project feedback widget and live debug telemetry (popstack)


<!-- release-note:site-latest@97e4485 -->
### site-latest (97e4485, 2026-12-28)
- 97e4485 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- d05049d feat: wire cross-project feedback widget and live debug telemetry (popstack)

</details>
