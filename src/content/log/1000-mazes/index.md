---
title: 1000 Mazes — Build & Deploy
date: 2026-12-28
updated: 2027-01-01
summary: I built 1000 Mazes, a simple top-down maze exploration game using Phaser and TypeScript.
type: game
tags:
  - game
  - phaser
  - typescript
  - prototype
---

I built 1000 Mazes, a simple top-down maze exploration game. The core loop involves navigating procedurally generated mazes to find an exit while avoiding obstacles.

## Gameplay and Features

The game is a straightforward maze runner with a focus on exploration and simple mechanics.

*   **Top-down perspective:** Classic 2D view of the maze environment.
*   **Procedural Generation:** Mazes are generated dynamically upon starting a new level.
*   **Player Movement:** Standard WASD or arrow key controls for movement.
*   **Goal:** Reach the designated exit point within the maze.

## Technical Choices

I chose this stack for its balance of rapid prototyping and manageable complexity for a small project.

*   **Framework:** Phaser was used for handling the game loop, rendering, and physics.
*   **Language:** TypeScript provided static typing to catch errors during development, which is helpful even for a small prototype.
*   **Rendering:** The maze structure is drawn directly onto the canvas using tile-based rendering logic within Phaser.

[Play 1000 Mazes →](/1000-mazes)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@cf253a5 -->
### site-latest (cf253a5, 2027-01-01)
- cf253a5 fix: [1000-mazes] Increase ball movement speed control options (#7)
- 04706b4 Merge pull request #6 from prophet-zopu/feat/issue-5-canvas-zoom
- feeff32 feat: add canvas zoom controls, pinch-to-zoom, and scroll zoom (#5)
- 602a173 feat(feedback): add App Check recaptcha-key to feedback-widget
- 8fb4439 ci: harden dispatch-feedback-status workflow (F-07)
- 8b54c1c refactor: split src/main.js into 8 focused modules
- 0c0a23b Merge pull request #3 from prophet-zopu/agent/issue-2
- eacd921 fix: [1000-mazes] Touch drag movement feels too fast and teleports through... (#2)


<!-- release-note:site-latest@04706b4 -->
### site-latest (04706b4, 2026-12-30)
- 04706b4 Merge pull request #6 from prophet-zopu/feat/issue-5-canvas-zoom
- feeff32 feat: add canvas zoom controls, pinch-to-zoom, and scroll zoom (#5)
- 602a173 feat(feedback): add App Check recaptcha-key to feedback-widget
- 8fb4439 ci: harden dispatch-feedback-status workflow (F-07)
- 8b54c1c refactor: split src/main.js into 8 focused modules
- 0c0a23b Merge pull request #3 from prophet-zopu/agent/issue-2
- eacd921 fix: [1000-mazes] Touch drag movement feels too fast and teleports through... (#2)
- 1aff1c3 chore: untrack dist build outputs and add pull_request CI


<!-- release-note:site-latest@602a173 -->
### site-latest (602a173, 2026-12-29)
- 602a173 feat(feedback): add App Check recaptcha-key to feedback-widget
- 8fb4439 ci: harden dispatch-feedback-status workflow (F-07)
- 8b54c1c refactor: split src/main.js into 8 focused modules
- 0c0a23b Merge pull request #3 from prophet-zopu/agent/issue-2
- eacd921 fix: [1000-mazes] Touch drag movement feels too fast and teleports through... (#2)
- 1aff1c3 chore: untrack dist build outputs and add pull_request CI
- 8797f26 Merge pull request #4 from prophet-zopu/agent/issue-1
- edca0a5 fix: [1000-mazes] User suggests changing the trail behind the ball from bl... (#1)


<!-- release-note:site-latest@8fb4439 -->
### site-latest (8fb4439, 2026-12-29)
- 8fb4439 ci: harden dispatch-feedback-status workflow (F-07)
- 8b54c1c refactor: split src/main.js into 8 focused modules
- 0c0a23b Merge pull request #3 from prophet-zopu/agent/issue-2
- eacd921 fix: [1000-mazes] Touch drag movement feels too fast and teleports through... (#2)
- 1aff1c3 chore: untrack dist build outputs and add pull_request CI
- 8797f26 Merge pull request #4 from prophet-zopu/agent/issue-1
- edca0a5 fix: [1000-mazes] User suggests changing the trail behind the ball from bl... (#1)
- ab822a7 ci: add dispatch-feedback-status workflow


<!-- release-note:site-latest@8b54c1c -->
### site-latest (8b54c1c, 2026-12-29)
- 8b54c1c refactor: split src/main.js into 8 focused modules
- 0c0a23b Merge pull request #3 from prophet-zopu/agent/issue-2
- eacd921 fix: [1000-mazes] Touch drag movement feels too fast and teleports through... (#2)
- 1aff1c3 chore: untrack dist build outputs and add pull_request CI
- 8797f26 Merge pull request #4 from prophet-zopu/agent/issue-1
- edca0a5 fix: [1000-mazes] User suggests changing the trail behind the ball from bl... (#1)
- ab822a7 ci: add dispatch-feedback-status workflow
- dc1e656 chore: commit pending local build and workspace updates


<!-- release-note:site-latest@1aff1c3 -->
### site-latest (1aff1c3, 2026-12-29)
- 1aff1c3 chore: untrack dist build outputs and add pull_request CI
- 8797f26 Merge pull request #4 from prophet-zopu/agent/issue-1
- edca0a5 fix: [1000-mazes] User suggests changing the trail behind the ball from bl... (#1)
- ab822a7 ci: add dispatch-feedback-status workflow
- dc1e656 chore: commit pending local build and workspace updates
- d40f919 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 847acdb feat: apply mobile thumb-ergonomic UI and add direct ball dragging
- 132d726 feat: wire cross-project feedback widget and live debug telemetry (1000-mazes)


<!-- release-note:site-latest@8797f26 -->
### site-latest (8797f26, 2026-12-29)
- 8797f26 Merge pull request #4 from prophet-zopu/agent/issue-1
- edca0a5 fix: [1000-mazes] User suggests changing the trail behind the ball from bl... (#1)
- ab822a7 ci: add dispatch-feedback-status workflow
- dc1e656 chore: commit pending local build and workspace updates
- d40f919 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 847acdb feat: apply mobile thumb-ergonomic UI and add direct ball dragging
- 132d726 feat: wire cross-project feedback widget and live debug telemetry (1000-mazes)


<!-- release-note:site-latest@ab822a7 -->
### site-latest (ab822a7, 2026-12-29)
- ab822a7 ci: add dispatch-feedback-status workflow
- dc1e656 chore: commit pending local build and workspace updates
- d40f919 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 847acdb feat: apply mobile thumb-ergonomic UI and add direct ball dragging
- 132d726 feat: wire cross-project feedback widget and live debug telemetry (1000-mazes)


<!-- release-note:site-latest@dc1e656 -->
### site-latest (dc1e656, 2026-12-29)
- dc1e656 chore: commit pending local build and workspace updates
- d40f919 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 847acdb feat: apply mobile thumb-ergonomic UI and add direct ball dragging
- 132d726 feat: wire cross-project feedback widget and live debug telemetry (1000-mazes)


<!-- release-note:site-latest@d40f919 -->
### site-latest (d40f919, 2026-12-28)
- d40f919 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 847acdb feat: apply mobile thumb-ergonomic UI and add direct ball dragging
- 132d726 feat: wire cross-project feedback widget and live debug telemetry (1000-mazes)

</details>
