---
title: Wowscape — A Stealth Prototype
date: 2026-12-28
updated: 2026-12-29
summary: I built Wowscape, a simple stealth prototype where I had to manage movement and line-of-sight mechanics.
type: game
tags:
  - stealth
  - prototype
  - threejs
  - typescript
---

I built Wowscape, a small project where the core loop involved navigating a simple environment while managing line-of-sight to avoid detection. It was a focused effort to nail down basic mechanics before expanding the scope.

## Gameplay and Features

The prototype focuses on the core tension of stealth mechanics:

*   **Movement:** I implemented basic character movement within a defined 3D space.
*   **Line-of-Sight:** The system calculates visibility between the player and static guard positions.
*   **Detection Logic:** Simple state changes occur when the player enters the guard's field of view.

## Technical Choices

I chose specific technologies to handle the 3D rendering and physics simulation:

*   **Three.js:** Used for rendering the 3D scene and handling the geometry.
*   **TypeScript:** I used TS throughout to maintain type safety, especially when dealing with vector math and game state objects.
*   **Canvas Integration:** The rendering pipeline was managed through the standard WebGL context provided by Three.js.

[Play Wowscape →](/wowscape)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@da1d74a -->
### site-latest (da1d74a, 2026-12-29)
- da1d74a feat(feedback): add App Check recaptcha-key to feedback-widget
- 681d7a6 ci: harden dispatch-feedback-status workflow (F-07)
- bdac433 chore: untrack dist build outputs and add pull_request CI
- 25584d0 ci: add dispatch-feedback-status workflow
- bb33bae chore: commit pending local build and workspace updates
- 79f9e5e fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e71e61b feat: wire cross-project feedback widget and live debug telemetry (wowscape)


<!-- release-note:site-latest@681d7a6 -->
### site-latest (681d7a6, 2026-12-29)
- 681d7a6 ci: harden dispatch-feedback-status workflow (F-07)
- bdac433 chore: untrack dist build outputs and add pull_request CI
- 25584d0 ci: add dispatch-feedback-status workflow
- bb33bae chore: commit pending local build and workspace updates
- 79f9e5e fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e71e61b feat: wire cross-project feedback widget and live debug telemetry (wowscape)


<!-- release-note:site-latest@bdac433 -->
### site-latest (bdac433, 2026-12-29)
- bdac433 chore: untrack dist build outputs and add pull_request CI
- 25584d0 ci: add dispatch-feedback-status workflow
- bb33bae chore: commit pending local build and workspace updates
- 79f9e5e fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e71e61b feat: wire cross-project feedback widget and live debug telemetry (wowscape)


<!-- release-note:site-latest@25584d0 -->
### site-latest (25584d0, 2026-12-29)
- 25584d0 ci: add dispatch-feedback-status workflow
- bb33bae chore: commit pending local build and workspace updates
- 79f9e5e fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e71e61b feat: wire cross-project feedback widget and live debug telemetry (wowscape)


<!-- release-note:site-latest@bb33bae -->
### site-latest (bb33bae, 2026-12-29)
- bb33bae chore: commit pending local build and workspace updates
- 79f9e5e fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e71e61b feat: wire cross-project feedback widget and live debug telemetry (wowscape)


<!-- release-note:site-latest@79f9e5e -->
### site-latest (79f9e5e, 2026-12-28)
- 79f9e5e fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e71e61b feat: wire cross-project feedback widget and live debug telemetry (wowscape)

</details>
