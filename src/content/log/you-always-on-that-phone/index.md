---
title: You Always On That Phone
date: 2026-12-28
updated: 2026-12-29
summary: I built a simple, narrative-driven game where the core loop involves managing a character's attention while navigating a chaotic phone interface.
type: game
tags:
  - prototype
  - story
  - meta
  - site
---

I built "You Always On That Phone," a short, experimental game that puts the player in the role of someone constantly distracted by their smartphone. The core loop is managing a character's focus against the onslaught of notifications, social media feeds, and incoming calls, all presented within a stylized mobile UI framework.

## Gameplay and Features

The game is designed to feel like a constant tug-of-war between the immediate, dopamine-driven stimuli of a phone and the deeper, more meaningful tasks the character needs to complete.

*   **Focus Management:** Players must actively choose which incoming "event" (a text, a game notification, a work email) to address, which directly impacts their character's mental state.
*   **Narrative Branching:** Decisions made under the pressure of constant digital interruptions lead to different narrative outcomes for the character.
*   **UI as Gameplay:** The entire interface is the game world; the visual language mimics modern mobile operating systems, making the distraction feel immediate and tangible.
*   **State Tracking:** I implemented a simple internal state machine to track the character's focus level, which degrades based on the frequency and type of interruptions.

## Technical Choices

I chose certain technologies to facilitate rapid prototyping of a highly interactive, UI-centric experience.

*   **Framework:** I used a lightweight framework to handle the state transitions inherent in a focus management game.
*   **Rendering:** The visual elements are rendered using a canvas-based approach to ensure smooth, responsive animations when the phone interface is being manipulated.
*   **Interactivity:** Input handling was tuned to feel immediate, mimicking the tactile response of interacting with a physical touchscreen.

[Play You Always On That Phone →](/you-always-on-that-phone)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@9fcb5ad -->
### site-latest (9fcb5ad, 2026-12-29)
- 9fcb5ad feat(feedback): add App Check recaptcha-key to feedback-widget
- 9fd5213 ci: harden dispatch-feedback-status workflow (F-07)
- 50c67ee chore: remove unused legacy root HTML duplicate
- 22fc7be chore: untrack dist build outputs and add pull_request CI
- 2374c11 ci: add dispatch-feedback-status workflow
- 6f65f87 chore: commit pending local build and workspace updates
- bd0bb66 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ed76b00 feat: wire cross-project feedback widget and live debug telemetry (you-always-on-that-phone)


<!-- release-note:site-latest@9fd5213 -->
### site-latest (9fd5213, 2026-12-29)
- 9fd5213 ci: harden dispatch-feedback-status workflow (F-07)
- 50c67ee chore: remove unused legacy root HTML duplicate
- 22fc7be chore: untrack dist build outputs and add pull_request CI
- 2374c11 ci: add dispatch-feedback-status workflow
- 6f65f87 chore: commit pending local build and workspace updates
- bd0bb66 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ed76b00 feat: wire cross-project feedback widget and live debug telemetry (you-always-on-that-phone)


<!-- release-note:site-latest@50c67ee -->
### site-latest (50c67ee, 2026-12-29)
- 50c67ee chore: remove unused legacy root HTML duplicate
- 22fc7be chore: untrack dist build outputs and add pull_request CI
- 2374c11 ci: add dispatch-feedback-status workflow
- 6f65f87 chore: commit pending local build and workspace updates
- bd0bb66 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ed76b00 feat: wire cross-project feedback widget and live debug telemetry (you-always-on-that-phone)


<!-- release-note:site-latest@22fc7be -->
### site-latest (22fc7be, 2026-12-29)
- 22fc7be chore: untrack dist build outputs and add pull_request CI
- 2374c11 ci: add dispatch-feedback-status workflow
- 6f65f87 chore: commit pending local build and workspace updates
- bd0bb66 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ed76b00 feat: wire cross-project feedback widget and live debug telemetry (you-always-on-that-phone)


<!-- release-note:site-latest@2374c11 -->
### site-latest (2374c11, 2026-12-29)
- 2374c11 ci: add dispatch-feedback-status workflow
- 6f65f87 chore: commit pending local build and workspace updates
- bd0bb66 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ed76b00 feat: wire cross-project feedback widget and live debug telemetry (you-always-on-that-phone)


<!-- release-note:site-latest@6f65f87 -->
### site-latest (6f65f87, 2026-12-29)
- 6f65f87 chore: commit pending local build and workspace updates
- bd0bb66 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ed76b00 feat: wire cross-project feedback widget and live debug telemetry (you-always-on-that-phone)


<!-- release-note:site-latest@bd0bb66 -->
### site-latest (bd0bb66, 2026-12-28)
- bd0bb66 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ed76b00 feat: wire cross-project feedback widget and live debug telemetry (you-always-on-that-phone)

</details>
