---
title: Rowing Game — Build & Deploy
date: 2026-12-28
updated: 2026-12-29
summary: I built a simple rowing game using Three.js and a canvas for physics simulation.
type: game
tags:
  - game
  - threejs
  - canvas
  - prototype
---

I built a simple rowing game. The core loop involves managing the physics of a virtual rowing machine, where the player controls the stroke timing and power to maximize distance or efficiency.

## Gameplay and Features

The game is a physics-based simulation focused purely on the act of rowing.

*   **Physics Simulation:** I implemented basic Newtonian physics to model the boat's movement based on the applied force during the drive phase.
*   **Input Handling:** Controls are mapped to simulate the catch, drive, and finish phases of a rowing stroke.
*   **Visual Representation:** The environment and boat are rendered using Three.js on an HTML canvas.
*   **Telemetry:** I included live debug telemetry to track key metrics like current velocity and power output during the stroke.

## Technical Choices

The decision to use Three.js over a dedicated 2D framework was driven by the need for a 3D representation of the water and the boat's motion, even if the core mechanics are 2D.

*   **Rendering:** Three.js was used for rendering the scene and geometry.
*   **Simulation Loop:** The game logic runs on a fixed-timestep loop to ensure consistent physics regardless of frame rate fluctuations.
*   **State Management:** A simple object-oriented approach was used to manage the state of the boat and the player's input.

[Play Rowing Game →](/rowing-game)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@b2b96a3 -->
### site-latest (b2b96a3, 2026-12-29)
- b2b96a3 feat(feedback): add App Check recaptcha-key to feedback-widget
- 9b29cb5 ci: harden dispatch-feedback-status workflow (F-07)
- 9e1c69f chore: untrack dist build outputs and add pull_request CI
- 8c70d4d ci: add dispatch-feedback-status workflow
- ec10922 chore: commit pending local build and workspace updates
- 7b53b33 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- db65d38 feat: wire cross-project feedback widget and live debug telemetry (rowing-game)


<!-- release-note:site-latest@9b29cb5 -->
### site-latest (9b29cb5, 2026-12-29)
- 9b29cb5 ci: harden dispatch-feedback-status workflow (F-07)
- 9e1c69f chore: untrack dist build outputs and add pull_request CI
- 8c70d4d ci: add dispatch-feedback-status workflow
- ec10922 chore: commit pending local build and workspace updates
- 7b53b33 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- db65d38 feat: wire cross-project feedback widget and live debug telemetry (rowing-game)


<!-- release-note:site-latest@9e1c69f -->
### site-latest (9e1c69f, 2026-12-29)
- 9e1c69f chore: untrack dist build outputs and add pull_request CI
- 8c70d4d ci: add dispatch-feedback-status workflow
- ec10922 chore: commit pending local build and workspace updates
- 7b53b33 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- db65d38 feat: wire cross-project feedback widget and live debug telemetry (rowing-game)


<!-- release-note:site-latest@8c70d4d -->
### site-latest (8c70d4d, 2026-12-29)
- 8c70d4d ci: add dispatch-feedback-status workflow
- ec10922 chore: commit pending local build and workspace updates
- 7b53b33 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- db65d38 feat: wire cross-project feedback widget and live debug telemetry (rowing-game)


<!-- release-note:site-latest@ec10922 -->
### site-latest (ec10922, 2026-12-29)
- ec10922 chore: commit pending local build and workspace updates
- 7b53b33 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- db65d38 feat: wire cross-project feedback widget and live debug telemetry (rowing-game)


<!-- release-note:site-latest@7b53b33 -->
### site-latest (7b53b33, 2026-12-28)
- 7b53b33 fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- db65d38 feat: wire cross-project feedback widget and live debug telemetry (rowing-game)

</details>
