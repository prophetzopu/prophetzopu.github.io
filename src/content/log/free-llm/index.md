---
title: Free Llm
date: 2026-12-28
updated: 2026-12-29
summary: I built a minimal web application to demonstrate a basic LLM interaction loop.
type: reference
topic: AI & Infrastructure
tags: [tool, meta, site, prototype]
---

I built Free Llm, a very basic web interface designed to showcase a simple interaction loop with a large language model. The core purpose is to provide a minimal environment where a user can input a prompt and receive a generated response, focusing purely on the front-end integration and basic state management.

## Features

*   Minimal user interface focused on prompt input and output display.
*   Basic state management to handle input, loading states, and final responses.
*   Implementation of a simple feedback mechanism (though the actual backend integration is abstracted for this version).

## Technical Choices

*   I kept the tech stack as lean as possible to focus on the core functionality.
*   The UI implementation prioritizes responsiveness, even if the feature set is currently small.
*   I used standard web technologies to ensure broad compatibility for this prototype.

[Play Free Llm →](/free-llm)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@79d5f11 -->
### site-latest (79d5f11, 2026-12-29)
- 79d5f11 feat(feedback): add App Check recaptcha-key to feedback-widget
- 3c32f84 ci: harden dispatch-feedback-status workflow (F-07)
- 9efd987 chore: untrack dist build outputs and add pull_request CI
- 1ea1b4f ci: add dispatch-feedback-status workflow
- d0f46ed chore: commit pending local build and workspace updates
- 5eb3ec4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 623d1fb feat: wire cross-project feedback widget and live debug telemetry (free-llm)


<!-- release-note:site-latest@3c32f84 -->
### site-latest (3c32f84, 2026-12-29)
- 3c32f84 ci: harden dispatch-feedback-status workflow (F-07)
- 9efd987 chore: untrack dist build outputs and add pull_request CI
- 1ea1b4f ci: add dispatch-feedback-status workflow
- d0f46ed chore: commit pending local build and workspace updates
- 5eb3ec4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 623d1fb feat: wire cross-project feedback widget and live debug telemetry (free-llm)


<!-- release-note:site-latest@9efd987 -->
### site-latest (9efd987, 2026-12-29)
- 9efd987 chore: untrack dist build outputs and add pull_request CI
- 1ea1b4f ci: add dispatch-feedback-status workflow
- d0f46ed chore: commit pending local build and workspace updates
- 5eb3ec4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 623d1fb feat: wire cross-project feedback widget and live debug telemetry (free-llm)


<!-- release-note:site-latest@1ea1b4f -->
### site-latest (1ea1b4f, 2026-12-29)
- 1ea1b4f ci: add dispatch-feedback-status workflow
- d0f46ed chore: commit pending local build and workspace updates
- 5eb3ec4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 623d1fb feat: wire cross-project feedback widget and live debug telemetry (free-llm)


<!-- release-note:site-latest@d0f46ed -->
### site-latest (d0f46ed, 2026-12-29)
- d0f46ed chore: commit pending local build and workspace updates
- 5eb3ec4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 623d1fb feat: wire cross-project feedback widget and live debug telemetry (free-llm)


<!-- release-note:site-latest@5eb3ec4 -->
### site-latest (5eb3ec4, 2026-12-28)
- 5eb3ec4 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 623d1fb feat: wire cross-project feedback widget and live debug telemetry (free-llm)

</details>
