---
title: Improv — Feedback Loop Prototype
date: 2026-12-28
updated: 2026-12-29
summary: I built a prototype for a cross-project feedback widget with live debug telemetry.
type: tool
tags: [tool, prototype, site, workflow]
---

I built Improv, a prototype designed to handle cross-project feedback and provide live debug telemetry directly within the site structure. The core loop involves interacting with the widget, which captures user input and streams debug data, allowing for immediate observation of the application state without leaving the current view.

## Features

*   **Cross-Project Feedback Widget:** A dedicated component allowing users to submit feedback that is intended to be relevant across multiple distinct projects.
*   **Live Debug Telemetry:** I implemented a system to stream internal application states and errors in real-time, visible to the developer while testing.
*   **Mobile Ergonomics:** I addressed UI issues specifically for mobile viewing, adopting a theme and ergonomic layout suitable for smaller screens.

## Technical Choices

*   **Component Architecture:** I focused on creating a reusable widget pattern that could be integrated into various parts of the site structure.
*   **Telemetry Implementation:** The telemetry system was designed to be lightweight, capturing key state changes without significant performance overhead.
*   **UI Refinements:** I prioritized fixing mobile UI inconsistencies to ensure the feedback mechanism was usable on different devices.

[Play Improv →](/improv)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@a0e3666 -->
### site-latest (a0e3666, 2026-12-29)
- a0e3666 feat(feedback): add App Check recaptcha-key to feedback-widget
- 4c4c999 ci: harden dispatch-feedback-status workflow (F-07)
- 5877839 chore: untrack dist build outputs and add pull_request CI
- 40175e7 ci: add dispatch-feedback-status workflow
- be720ac chore: commit pending local build and workspace updates
- a50ebd0 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ca1745d feat: wire cross-project feedback widget and live debug telemetry (improv)


<!-- release-note:site-latest@4c4c999 -->
### site-latest (4c4c999, 2026-12-29)
- 4c4c999 ci: harden dispatch-feedback-status workflow (F-07)
- 5877839 chore: untrack dist build outputs and add pull_request CI
- 40175e7 ci: add dispatch-feedback-status workflow
- be720ac chore: commit pending local build and workspace updates
- a50ebd0 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ca1745d feat: wire cross-project feedback widget and live debug telemetry (improv)


<!-- release-note:site-latest@5877839 -->
### site-latest (5877839, 2026-12-29)
- 5877839 chore: untrack dist build outputs and add pull_request CI
- 40175e7 ci: add dispatch-feedback-status workflow
- be720ac chore: commit pending local build and workspace updates
- a50ebd0 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ca1745d feat: wire cross-project feedback widget and live debug telemetry (improv)


<!-- release-note:site-latest@40175e7 -->
### site-latest (40175e7, 2026-12-29)
- 40175e7 ci: add dispatch-feedback-status workflow
- be720ac chore: commit pending local build and workspace updates
- a50ebd0 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ca1745d feat: wire cross-project feedback widget and live debug telemetry (improv)


<!-- release-note:site-latest@be720ac -->
### site-latest (be720ac, 2026-12-29)
- be720ac chore: commit pending local build and workspace updates
- a50ebd0 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ca1745d feat: wire cross-project feedback widget and live debug telemetry (improv)


<!-- release-note:site-latest@a50ebd0 -->
### site-latest (a50ebd0, 2026-12-28)
- a50ebd0 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- ca1745d feat: wire cross-project feedback widget and live debug telemetry (improv)

</details>
