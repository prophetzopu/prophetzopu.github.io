---
title: Morphoria
date: 2026-12-20
updated: 2026-12-28
summary: Explore 3D creature previews and a quick arcade selector built for mobile-friendly interactive play.
tags:
  - game
  - threejs
  - typescript
  - prototype
---

I built Morphoria to give players an interactive space for creature discovery, featuring real-time 3D previews and a streamlined arcade selector. The core loop revolves around browsing the Morphopedia, inspecting creature models up close, and jumping straight into fast sessions via the quick arcade mode.

Here are the key features and technical choices that went into the build:

- **Morphopedia 3D Previews:** Integrated interactive model viewers directly onto creature cards so players can inspect details without leaving the catalog.
- **Quick Arcade Selector:** Designed a streamlined selection menu to drop users straight into gameplay with minimal friction.
- **Mobile-First Ergonomics:** Audited and refined the touch targets and thumb zones to ensure a comfortable handheld layout.
- **Cross-Project Feedback Widget:** Attached robust telemetry, version tracking, and debug states to capture actionable user feedback in real time.

[Play Morphoria →](/morphoria)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@529997b -->
### site-latest (529997b, 2026-12-28)
- 529997b feat: wire cross-project feedback widget and live debug telemetry (morphoria)
- 603465e feat: add Show Debug Info toggle in graphics settings
- 88f8bf3 Merge pull request #24 from prophet-zopu/agent/issue-6
- 285ebbb fix: [morphoria] Tutorial joystick hint blocks the 'click anywhere' joysti... (#6)
- e2a5aba fix: remove black-translucent status bar scrim on iOS 26.1+/27
- b8732a1 fix: enforce editor organ/complexity limits when adding parts
- 8dbef81 Fix dispatch target repo slug to prophet-zopu/feedback-system
- 25a5c8a ci: add dispatch-feedback-status workflow


<!-- release-note:site-latest@603465e -->
### site-latest (603465e, 2026-12-28)
- 603465e feat: add Show Debug Info toggle in graphics settings
- 88f8bf3 Merge pull request #24 from prophet-zopu/agent/issue-6
- 285ebbb fix: [morphoria] Tutorial joystick hint blocks the 'click anywhere' joysti... (#6)
- e2a5aba fix: remove black-translucent status bar scrim on iOS 26.1+/27
- b8732a1 fix: enforce editor organ/complexity limits when adding parts
- 8dbef81 Fix dispatch target repo slug to prophet-zopu/feedback-system
- 25a5c8a ci: add dispatch-feedback-status workflow
- 835268b Merge pull request #15 from prophet-zopu/agent/issue-13

</details>
