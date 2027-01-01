---
title: Design Patterns
date: 2026-12-28
updated: 2026-12-29
summary: I built a prototype to visualize common software design patterns through interactive gameplay.
type: reference
topic: Architecture & Patterns
tags: [prototype, tutorial, meta, reference]
---

I built a prototype called Design Patterns. The core loop involves navigating a simple environment where I encounter scenarios that require the application of specific software design patterns to progress or solve a puzzle. It's less about high-fidelity gameplay and more about demonstrating how these abstract concepts translate into tangible, interactive mechanics.

## Gameplay and Features

The project focuses on making abstract computer science concepts concrete.

*   **Pattern Implementation:** Each level or encounter is designed to force the player to identify and apply a specific pattern (e.g., Singleton, Observer, Factory).
*   **Interactive Scenarios:** Instead of just reading definitions, I built small, playable simulations that demonstrate the pattern's intended use case.
*   **Live Debugging Telemetry:** I integrated a feedback widget that provides live telemetry on how the player's choices map to the underlying architectural decisions being simulated.
*   **Mobile Ergonomics:** I prioritized a functional mobile UI, adopting theme and debug states to ensure the core loop remains accessible on smaller screens.

## Technical Choices

I made several specific technical decisions to keep the prototype lightweight and focused on the educational aspect.

*   **Framework:** I chose a framework that allowed for rapid prototyping of state changes and component interactions, which is crucial when demonstrating architectural patterns.
*   **State Management:** The system is heavily reliant on explicit state transitions, which mirrors how many design patterns manage object lifecycles.
*   **UI Layer:** I built the UI to be highly modular, allowing the presentation layer to be swapped or modified without affecting the core logic—a demonstration of the Strategy pattern in action.

[Play Design Patterns →](/design-patterns)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@06181d7 -->
### site-latest (06181d7, 2026-12-29)
- 06181d7 feat(feedback): add App Check recaptcha-key to feedback-widget
- 0047e1a ci: harden dispatch-feedback-status workflow (F-07)
- a9024ba chore: untrack dist build outputs and add pull_request CI
- ecde289 ci: add dispatch-feedback-status workflow
- d38785a chore: commit pending local build and workspace updates
- 047f1f7 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9fa3096 feat: wire cross-project feedback widget and live debug telemetry (design-patterns)


<!-- release-note:site-latest@0047e1a -->
### site-latest (0047e1a, 2026-12-29)
- 0047e1a ci: harden dispatch-feedback-status workflow (F-07)
- a9024ba chore: untrack dist build outputs and add pull_request CI
- ecde289 ci: add dispatch-feedback-status workflow
- d38785a chore: commit pending local build and workspace updates
- 047f1f7 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9fa3096 feat: wire cross-project feedback widget and live debug telemetry (design-patterns)


<!-- release-note:site-latest@a9024ba -->
### site-latest (a9024ba, 2026-12-29)
- a9024ba chore: untrack dist build outputs and add pull_request CI
- ecde289 ci: add dispatch-feedback-status workflow
- d38785a chore: commit pending local build and workspace updates
- 047f1f7 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9fa3096 feat: wire cross-project feedback widget and live debug telemetry (design-patterns)


<!-- release-note:site-latest@ecde289 -->
### site-latest (ecde289, 2026-12-29)
- ecde289 ci: add dispatch-feedback-status workflow
- d38785a chore: commit pending local build and workspace updates
- 047f1f7 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9fa3096 feat: wire cross-project feedback widget and live debug telemetry (design-patterns)


<!-- release-note:site-latest@d38785a -->
### site-latest (d38785a, 2026-12-29)
- d38785a chore: commit pending local build and workspace updates
- 047f1f7 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9fa3096 feat: wire cross-project feedback widget and live debug telemetry (design-patterns)


<!-- release-note:site-latest@047f1f7 -->
### site-latest (047f1f7, 2026-12-28)
- 047f1f7 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 9fa3096 feat: wire cross-project feedback widget and live debug telemetry (design-patterns)

</details>
