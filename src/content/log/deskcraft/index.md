---
title: Deskcraft — Prototype Build
date: 2026-12-28
updated: 2026-12-29
summary: I built Deskcraft, a small prototype focusing on a core loop of interaction and feedback.
type: game
tags: [prototype, tool, site, typescript]
---

I built Deskcraft as a small, interactive prototype. The core loop involves interacting with a simulated environment to test basic interaction patterns and gather immediate feedback on the user experience.

## Core Concept and Features

Deskcraft is a minimal application designed to test interaction fidelity. It currently features:

*   A basic interactive environment where user actions trigger observable state changes.
*   Implementation of a feedback widget that allows cross-project communication.
*   Live debug telemetry integrated directly into the interface for real-time inspection.
*   Adoption of a mobile-ergonomic UI structure to test responsiveness.

## Technical Choices

I made several specific technical decisions during the build phase:

*   Used TypeScript throughout the codebase to maintain type safety during rapid prototyping.
*   Implemented a dynamic UI theme system to test visual state changes.
*   Focused on modularity, separating the core logic from the presentation layer to facilitate future feature additions.

[Play Deskcraft →](/deskcraft)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@166ef80 -->
### site-latest (166ef80, 2026-12-29)
- 166ef80 feat(feedback): add App Check recaptcha-key to feedback-widget
- a703c93 ci: harden dispatch-feedback-status workflow (F-07)
- d31f0ca chore: untrack dist build outputs and add pull_request CI
- 469e114 ci: add dispatch-feedback-status workflow
- 7279a1f chore: commit pending local build and workspace updates
- eef239f fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 1d1fd29 feat: wire cross-project feedback widget and live debug telemetry (deskcraft)


<!-- release-note:site-latest@a703c93 -->
### site-latest (a703c93, 2026-12-29)
- a703c93 ci: harden dispatch-feedback-status workflow (F-07)
- d31f0ca chore: untrack dist build outputs and add pull_request CI
- 469e114 ci: add dispatch-feedback-status workflow
- 7279a1f chore: commit pending local build and workspace updates
- eef239f fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 1d1fd29 feat: wire cross-project feedback widget and live debug telemetry (deskcraft)


<!-- release-note:site-latest@d31f0ca -->
### site-latest (d31f0ca, 2026-12-29)
- d31f0ca chore: untrack dist build outputs and add pull_request CI
- 469e114 ci: add dispatch-feedback-status workflow
- 7279a1f chore: commit pending local build and workspace updates
- eef239f fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 1d1fd29 feat: wire cross-project feedback widget and live debug telemetry (deskcraft)


<!-- release-note:site-latest@469e114 -->
### site-latest (469e114, 2026-12-29)
- 469e114 ci: add dispatch-feedback-status workflow
- 7279a1f chore: commit pending local build and workspace updates
- eef239f fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 1d1fd29 feat: wire cross-project feedback widget and live debug telemetry (deskcraft)


<!-- release-note:site-latest@7279a1f -->
### site-latest (7279a1f, 2026-12-29)
- 7279a1f chore: commit pending local build and workspace updates
- eef239f fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 1d1fd29 feat: wire cross-project feedback widget and live debug telemetry (deskcraft)


<!-- release-note:site-latest@eef239f -->
### site-latest (eef239f, 2026-12-28)
- eef239f fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 1d1fd29 feat: wire cross-project feedback widget and live debug telemetry (deskcraft)

</details>
