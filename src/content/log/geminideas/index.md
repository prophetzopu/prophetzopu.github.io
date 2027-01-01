---
title: Geminideas — A Minimalist Narrative Prototype
date: 2026-12-28
updated: 2026-12-29
summary: I built Geminideas as a minimalist narrative prototype focused on atmosphere and choice.
type: game
tags: [prototype, story, stealth, typescript, canvas]
---

I built Geminideas as a minimalist narrative prototype. The core loop involves navigating a small, atmospheric environment, making choices that influence the unfolding story, and managing a very simple stealth mechanic. It’s less about action and more about mood and consequence.

## Gameplay and Features

The game is intentionally sparse, focusing on delivering a specific narrative tone through environmental storytelling and player agency.

*   **Atmospheric Focus:** The visual style is deliberately muted, relying on lighting and sound design (though sound is minimal in this initial build) to convey tension.
*   **Stealth Mechanics:** The player can move between light and shadow, with detection being a binary state (noticed/unnoticed) rather than a complex system.
*   **Narrative Choices:** Key decision points trigger branching dialogue or environmental changes, altering the immediate story path.
*   **Canvas Rendering:** I chose the HTML5 Canvas API for rendering the entire environment, allowing for precise control over drawing and frame timing.

## Technical Choices

The technical foundation needed to keep the scope tight while maintaining a cohesive feel.

*   **Language:** I used TypeScript throughout the project to ensure type safety, which helped manage the state complexity of the narrative system.
*   **Rendering Engine:** The game logic is driven by a custom canvas renderer, avoiding heavy game engines to keep the footprint small.
*   **State Management:** The story progression and player state are managed via a centralized object, making it easy to track which narrative branch the player is currently on.

[Play Geminideas →](/geminideas)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@b5b7557 -->
### site-latest (b5b7557, 2026-12-29)
- b5b7557 feat(feedback): add App Check recaptcha-key to feedback-widget
- af91ba6 ci: harden dispatch-feedback-status workflow (F-07)
- a120aa1 chore: untrack dist build outputs and add pull_request CI
- 5ec8504 ci: add dispatch-feedback-status workflow
- ffe9963 chore: commit pending local build and workspace updates
- f1e264a fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e344d56 feat: wire cross-project feedback widget and live debug telemetry (geminideas)


<!-- release-note:site-latest@af91ba6 -->
### site-latest (af91ba6, 2026-12-29)
- af91ba6 ci: harden dispatch-feedback-status workflow (F-07)
- a120aa1 chore: untrack dist build outputs and add pull_request CI
- 5ec8504 ci: add dispatch-feedback-status workflow
- ffe9963 chore: commit pending local build and workspace updates
- f1e264a fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e344d56 feat: wire cross-project feedback widget and live debug telemetry (geminideas)


<!-- release-note:site-latest@a120aa1 -->
### site-latest (a120aa1, 2026-12-29)
- a120aa1 chore: untrack dist build outputs and add pull_request CI
- 5ec8504 ci: add dispatch-feedback-status workflow
- ffe9963 chore: commit pending local build and workspace updates
- f1e264a fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e344d56 feat: wire cross-project feedback widget and live debug telemetry (geminideas)


<!-- release-note:site-latest@5ec8504 -->
### site-latest (5ec8504, 2026-12-29)
- 5ec8504 ci: add dispatch-feedback-status workflow
- ffe9963 chore: commit pending local build and workspace updates
- f1e264a fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e344d56 feat: wire cross-project feedback widget and live debug telemetry (geminideas)


<!-- release-note:site-latest@ffe9963 -->
### site-latest (ffe9963, 2026-12-29)
- ffe9963 chore: commit pending local build and workspace updates
- f1e264a fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e344d56 feat: wire cross-project feedback widget and live debug telemetry (geminideas)


<!-- release-note:site-latest@f1e264a -->
### site-latest (f1e264a, 2026-12-28)
- f1e264a fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- e344d56 feat: wire cross-project feedback widget and live debug telemetry (geminideas)


<!-- release-note:site-latest@e344d56 -->
### site-latest (e344d56, 2026-12-28)
- e344d56 feat: wire cross-project feedback widget and live debug telemetry (geminideas)

</details>
