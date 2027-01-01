---
title: A Day In The Life
date: 2026-12-28
updated: 2026-12-29
summary: I built a prototype simulating a day in the life of a developer using Three.js and Canvas.
type: game
tags: [game-dev, threejs, prototype, workflow]
---

I built a prototype called "A Day In The Life." The core loop is a simple simulation where I navigate a stylized environment representing a developer's day, focusing on the feeling of the workflow rather than deep mechanics.

## Gameplay and Features

This is less of a traditional game and more of an interactive demonstration of a development cycle.

*   **Environment:** A simple, navigable 3D scene built with Three.js.
*   **Simulation Focus:** The experience is designed to mimic the progression of a workday.
*   **UI Integration:** I incorporated UI elements that allow for debugging and theme switching, making the interface feel integrated into the simulation.
*   **Telemetry:** I added a live debug telemetry system to track the state of the simulation during play.

## Technical Choices

The primary goal was to keep the technical footprint manageable while demonstrating core web technologies.

*   **Rendering:** Used Three.js for the 3D rendering pipeline.
*   **UI Layer:** Leveraged Canvas for custom UI elements that needed to interact directly with the 3D scene state.
*   **State Management:** Kept the simulation state relatively flat to keep the prototype lightweight.
*   **Responsiveness:** Implemented basic mobile ergonomic UI adjustments to ensure the experience was usable on smaller viewports.

[Play A Day In The Life →](/a-day-in-the-life)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@8df3775 -->
### site-latest (8df3775, 2026-12-29)
- 8df3775 feat(feedback): add App Check recaptcha-key to feedback-widget
- 5e7724f ci: harden dispatch-feedback-status workflow (F-07)
- e0a8cf4 chore: untrack dist build outputs and add pull_request CI
- bd35a94 ci: add dispatch-feedback-status workflow
- 76ae449 chore: commit pending local build and workspace updates
- 88cc0a4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 7b4816f feat: wire cross-project feedback widget and live debug telemetry (a-day-in-the-life)


<!-- release-note:site-latest@5e7724f -->
### site-latest (5e7724f, 2026-12-29)
- 5e7724f ci: harden dispatch-feedback-status workflow (F-07)
- e0a8cf4 chore: untrack dist build outputs and add pull_request CI
- bd35a94 ci: add dispatch-feedback-status workflow
- 76ae449 chore: commit pending local build and workspace updates
- 88cc0a4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 7b4816f feat: wire cross-project feedback widget and live debug telemetry (a-day-in-the-life)


<!-- release-note:site-latest@e0a8cf4 -->
### site-latest (e0a8cf4, 2026-12-29)
- e0a8cf4 chore: untrack dist build outputs and add pull_request CI
- bd35a94 ci: add dispatch-feedback-status workflow
- 76ae449 chore: commit pending local build and workspace updates
- 88cc0a4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 7b4816f feat: wire cross-project feedback widget and live debug telemetry (a-day-in-the-life)


<!-- release-note:site-latest@bd35a94 -->
### site-latest (bd35a94, 2026-12-29)
- bd35a94 ci: add dispatch-feedback-status workflow
- 76ae449 chore: commit pending local build and workspace updates
- 88cc0a4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 7b4816f feat: wire cross-project feedback widget and live debug telemetry (a-day-in-the-life)


<!-- release-note:site-latest@76ae449 -->
### site-latest (76ae449, 2026-12-29)
- 76ae449 chore: commit pending local build and workspace updates
- 88cc0a4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 7b4816f feat: wire cross-project feedback widget and live debug telemetry (a-day-in-the-life)


<!-- release-note:site-latest@88cc0a4 -->
### site-latest (88cc0a4, 2026-12-28)
- 88cc0a4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 7b4816f feat: wire cross-project feedback widget and live debug telemetry (a-day-in-the-life)

</details>
