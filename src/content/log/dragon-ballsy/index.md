---
title: Dragon Ballsy — A Prototype
date: 2026-12-28
updated: 2026-12-31
summary: I built Dragon Ballsy, a stealth-action prototype where the core loop involves navigating a level while managing a limited energy resource.
type: game
tags:
  - stealth
  - action
  - prototype
  - threejs
---

I built Dragon Ballsy, a prototype focused on a core stealth-action loop. The objective is to navigate a level, avoiding detection while managing a finite energy resource that dictates movement and ability usage.

## Gameplay and Features

The game is built around a small, contained environment where player movement and interaction are the primary mechanics.

*   **Core Loop:** Move, observe, and act within a defined level structure.
*   **Stealth Mechanic:** Detection is tied to line-of-sight and proximity to guards.
*   **Resource Management:** A limited energy pool governs actions, forcing tactical decisions about when to engage or hide.
*   **Live Debug Telemetry:** I integrated a widget to monitor the game state and debug telemetry in real-time during playtesting.

## Technical Choices

I chose specific technologies to handle the 3D rendering and game logic for this prototype.

*   **Rendering:** Used Three.js for handling the 3D scene and rendering the environment.
*   **Structure:** The application is built using TypeScript for type safety across the game logic.
*   **Feedback System:** Implemented a cross-project feedback widget to gather immediate player input during testing.

[Play Dragon Ballsy →](/dragon-ballsy)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@55fb331 -->
### site-latest (55fb331, 2026-12-31)
- 55fb331 fix: [dragon-ballsy] The feedback form goes off the screen if I have a lot... (#12)
- a2f9408 fix: [dragon-ballsy] User suggests adding a zoom control feature to allow... (#7) (#9)
- 49ec947 feat: add floating joystick, gesture controls, multi-touch, and combo abilities (#6, #8) (#11)
- cc1a3fa feat: add enemy Ki attack deflection via melee swat and parry barrier (#2) (#4)
- 182aed8 feat: add mouse pointer and touch tracking for Ki attacks (#1) (#3)
- ba7d534 fix: prevent undefined projectile crash when Zenkai clears projectiles mid-loop
- 6bbd2e4 feat(feedback): add App Check recaptcha-key to feedback-widget
- 7f97d11 ci: harden dispatch-feedback-status workflow (F-07)


<!-- release-note:site-latest@a2f9408 -->
### site-latest (a2f9408, 2026-12-31)
- a2f9408 fix: [dragon-ballsy] User suggests adding a zoom control feature to allow... (#7) (#9)
- 49ec947 feat: add floating joystick, gesture controls, multi-touch, and combo abilities (#6, #8) (#11)
- cc1a3fa feat: add enemy Ki attack deflection via melee swat and parry barrier (#2) (#4)
- 182aed8 feat: add mouse pointer and touch tracking for Ki attacks (#1) (#3)
- ba7d534 fix: prevent undefined projectile crash when Zenkai clears projectiles mid-loop
- 6bbd2e4 feat(feedback): add App Check recaptcha-key to feedback-widget
- 7f97d11 ci: harden dispatch-feedback-status workflow (F-07)
- 6915608 chore: untrack dist build outputs and add pull_request CI


<!-- release-note:site-latest@49ec947 -->
### site-latest (49ec947, 2026-12-30)
- 49ec947 feat: add floating joystick, gesture controls, multi-touch, and combo abilities (#6, #8) (#11)
- cc1a3fa feat: add enemy Ki attack deflection via melee swat and parry barrier (#2) (#4)
- 182aed8 feat: add mouse pointer and touch tracking for Ki attacks (#1) (#3)
- ba7d534 fix: prevent undefined projectile crash when Zenkai clears projectiles mid-loop
- 6bbd2e4 feat(feedback): add App Check recaptcha-key to feedback-widget
- 7f97d11 ci: harden dispatch-feedback-status workflow (F-07)
- 6915608 chore: untrack dist build outputs and add pull_request CI
- 26e41ad ci: add dispatch-feedback-status workflow


<!-- release-note:site-latest@cc1a3fa -->
### site-latest (cc1a3fa, 2026-12-30)
- cc1a3fa feat: add enemy Ki attack deflection via melee swat and parry barrier (#2) (#4)
- 182aed8 feat: add mouse pointer and touch tracking for Ki attacks (#1) (#3)
- ba7d534 fix: prevent undefined projectile crash when Zenkai clears projectiles mid-loop
- 6bbd2e4 feat(feedback): add App Check recaptcha-key to feedback-widget
- 7f97d11 ci: harden dispatch-feedback-status workflow (F-07)
- 6915608 chore: untrack dist build outputs and add pull_request CI
- 26e41ad ci: add dispatch-feedback-status workflow
- 9cbdd34 chore: commit pending local build and workspace updates


<!-- release-note:site-latest@182aed8 -->
### site-latest (182aed8, 2026-12-30)
- 182aed8 feat: add mouse pointer and touch tracking for Ki attacks (#1) (#3)
- ba7d534 fix: prevent undefined projectile crash when Zenkai clears projectiles mid-loop
- 6bbd2e4 feat(feedback): add App Check recaptcha-key to feedback-widget
- 7f97d11 ci: harden dispatch-feedback-status workflow (F-07)
- 6915608 chore: untrack dist build outputs and add pull_request CI
- 26e41ad ci: add dispatch-feedback-status workflow
- 9cbdd34 chore: commit pending local build and workspace updates
- 7b48ea8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes


<!-- release-note:site-latest@ba7d534 -->
### site-latest (ba7d534, 2026-12-30)
- ba7d534 fix: prevent undefined projectile crash when Zenkai clears projectiles mid-loop
- 6bbd2e4 feat(feedback): add App Check recaptcha-key to feedback-widget
- 7f97d11 ci: harden dispatch-feedback-status workflow (F-07)
- 6915608 chore: untrack dist build outputs and add pull_request CI
- 26e41ad ci: add dispatch-feedback-status workflow
- 9cbdd34 chore: commit pending local build and workspace updates
- 7b48ea8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 5a67c2d feat: wire cross-project feedback widget and live debug telemetry (dragon-ballsy)


<!-- release-note:site-latest@6bbd2e4 -->
### site-latest (6bbd2e4, 2026-12-29)
- 6bbd2e4 feat(feedback): add App Check recaptcha-key to feedback-widget
- 7f97d11 ci: harden dispatch-feedback-status workflow (F-07)
- 6915608 chore: untrack dist build outputs and add pull_request CI
- 26e41ad ci: add dispatch-feedback-status workflow
- 9cbdd34 chore: commit pending local build and workspace updates
- 7b48ea8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 5a67c2d feat: wire cross-project feedback widget and live debug telemetry (dragon-ballsy)


<!-- release-note:site-latest@7f97d11 -->
### site-latest (7f97d11, 2026-12-29)
- 7f97d11 ci: harden dispatch-feedback-status workflow (F-07)
- 6915608 chore: untrack dist build outputs and add pull_request CI
- 26e41ad ci: add dispatch-feedback-status workflow
- 9cbdd34 chore: commit pending local build and workspace updates
- 7b48ea8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 5a67c2d feat: wire cross-project feedback widget and live debug telemetry (dragon-ballsy)


<!-- release-note:site-latest@6915608 -->
### site-latest (6915608, 2026-12-29)
- 6915608 chore: untrack dist build outputs and add pull_request CI
- 26e41ad ci: add dispatch-feedback-status workflow
- 9cbdd34 chore: commit pending local build and workspace updates
- 7b48ea8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 5a67c2d feat: wire cross-project feedback widget and live debug telemetry (dragon-ballsy)


<!-- release-note:site-latest@26e41ad -->
### site-latest (26e41ad, 2026-12-29)
- 26e41ad ci: add dispatch-feedback-status workflow
- 9cbdd34 chore: commit pending local build and workspace updates
- 7b48ea8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 5a67c2d feat: wire cross-project feedback widget and live debug telemetry (dragon-ballsy)


<!-- release-note:site-latest@9cbdd34 -->
### site-latest (9cbdd34, 2026-12-29)
- 9cbdd34 chore: commit pending local build and workspace updates
- 7b48ea8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 5a67c2d feat: wire cross-project feedback widget and live debug telemetry (dragon-ballsy)


<!-- release-note:site-latest@7b48ea8 -->
### site-latest (7b48ea8, 2026-12-28)
- 7b48ea8 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 5a67c2d feat: wire cross-project feedback widget and live debug telemetry (dragon-ballsy)

</details>
