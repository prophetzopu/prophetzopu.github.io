---
title: Wow Forever Calculator
date: 2026-12-28
updated: 2026-12-29
summary: I built a tool to calculate World of Warcraft talent points based on specific criteria.
type: tool
tags: [tool, rpg, typescript, site]
---

I built the Wow Forever Calculator. It's a simple web tool designed to help players quickly figure out their talent point allocation in World of Warcraft based on predefined character builds or goals. The core loop is straightforward: input your character's current state or desired outcome, and the calculator outputs the resulting talent distribution.

## Features

*   Calculates talent point usage based on specified character archetypes.
*   Allows for input defining current specialization and desired specialization.
*   Provides a clear breakdown of points allocated to different talent trees.
*   Implemented using TypeScript for type safety across the calculation logic.

## Technical Choices

*   The application is built as a static site to keep deployment simple and fast.
*   I used a component-based approach to manage the state of the input forms and the resulting output display.
*   The underlying logic handles the complex math involved in WoW talent point progression.

[Play Wow Forever Calculator →](/wow-forever-calculator)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@9dca962 -->
### site-latest (9dca962, 2026-12-29)
- 9dca962 feat(feedback): add App Check recaptcha-key to feedback-widget
- f434a83 ci: harden dispatch-feedback-status workflow (F-07)
- 6e80399 chore: untrack dist build outputs and add pull_request CI
- a91e85d ci: add dispatch-feedback-status workflow
- 0fbe718 chore: commit pending local build and workspace updates
- 8a184ec fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 27ea388 chore: add data-app-version and dynamic build-time version/SHA injection for feedback widget
- ebe8cdc feat: add cross-project feedback widget with debug state


<!-- release-note:site-latest@f434a83 -->
### site-latest (f434a83, 2026-12-29)
- f434a83 ci: harden dispatch-feedback-status workflow (F-07)
- 6e80399 chore: untrack dist build outputs and add pull_request CI
- a91e85d ci: add dispatch-feedback-status workflow
- 0fbe718 chore: commit pending local build and workspace updates
- 8a184ec fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 27ea388 chore: add data-app-version and dynamic build-time version/SHA injection for feedback widget
- ebe8cdc feat: add cross-project feedback widget with debug state


<!-- release-note:site-latest@6e80399 -->
### site-latest (6e80399, 2026-12-29)
- 6e80399 chore: untrack dist build outputs and add pull_request CI
- a91e85d ci: add dispatch-feedback-status workflow
- 0fbe718 chore: commit pending local build and workspace updates
- 8a184ec fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 27ea388 chore: add data-app-version and dynamic build-time version/SHA injection for feedback widget
- ebe8cdc feat: add cross-project feedback widget with debug state


<!-- release-note:site-latest@a91e85d -->
### site-latest (a91e85d, 2026-12-29)
- a91e85d ci: add dispatch-feedback-status workflow
- 0fbe718 chore: commit pending local build and workspace updates
- 8a184ec fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 27ea388 chore: add data-app-version and dynamic build-time version/SHA injection for feedback widget
- ebe8cdc feat: add cross-project feedback widget with debug state


<!-- release-note:site-latest@0fbe718 -->
### site-latest (0fbe718, 2026-12-29)
- 0fbe718 chore: commit pending local build and workspace updates
- 8a184ec fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 27ea388 chore: add data-app-version and dynamic build-time version/SHA injection for feedback widget
- ebe8cdc feat: add cross-project feedback widget with debug state


<!-- release-note:site-latest@8a184ec -->
### site-latest (8a184ec, 2026-12-28)
- 8a184ec fix(mobile-ui): add uiTheme and remediate mobile-ergonomic-ui violations
- 27ea388 chore: add data-app-version and dynamic build-time version/SHA injection for feedback widget
- ebe8cdc feat: add cross-project feedback widget with debug state


<!-- release-note:site-latest@ebe8cdc -->
### site-latest (ebe8cdc, 2026-12-28)
- ebe8cdc feat: add cross-project feedback widget with debug state

</details>
