---
title: Gdpr Compliant Analytics
date: 2026-12-29
updated: 2026-12-30
summary: I added a cross-project feedback widget and live debug telemetry to Gdpr Compliant Analytics for better user insight.
type: reference
topic: Web & Privacy
tags:
  - site
  - meta
  - workflow
---

I built Gdpr Compliant Analytics to provide a streamlined, privacy-respecting way to track metrics without the usual tracking bloat. The core loop revolves around collecting essential data while maintaining strict compliance, and this update focuses on bridging the gap between user interaction and live system telemetry.

Here is what went into this release:

## Features & Technical Choices

- **Cross-Project Feedback Widget:** Integrated a direct feedback mechanism so users can report issues or share thoughts without leaving the interface.
- **Live Debug Telemetry:** Added real-time telemetry wiring to monitor application health and performance states instantly.
- **Mobile UI Refinements:** Adopted consistent UI themes, debug controls, and mobile-ergonomic layouts for better usability on smaller screens.

[Play Gdpr Compliant Analytics →](/gdpr-compliant-analytics)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@61dbc87 -->
### site-latest (61dbc87, 2026-12-30)
- 61dbc87 fix: restore light editorial theme and desktop layout framing (#1) (#2)
- 6c253b2 feat(feedback): add App Check recaptcha-key to feedback-widget
- 3612a9c ci: harden dispatch-feedback-status workflow (F-07)
- d2c78a2 fix: escape braces in HTML code blocks for Astro release sync
- 65623a3 chore: untrack dist build outputs and add pull_request CI
- 3bb1433 ci: add dispatch-feedback-status workflow
- f78de78 chore: commit pending local build and workspace updates
- 9fb8347 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes


<!-- release-note:site-latest@6c253b2 -->
### site-latest (6c253b2, 2026-12-29)
- 6c253b2 feat(feedback): add App Check recaptcha-key to feedback-widget
- 3612a9c ci: harden dispatch-feedback-status workflow (F-07)
- d2c78a2 fix: escape braces in HTML code blocks for Astro release sync
- 65623a3 chore: untrack dist build outputs and add pull_request CI
- 3bb1433 ci: add dispatch-feedback-status workflow
- f78de78 chore: commit pending local build and workspace updates
- 9fb8347 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 3eba534 feat: wire cross-project feedback widget and live debug telemetry (gdpr-compliant-analytics)


<!-- release-note:site-latest@3612a9c -->
### site-latest (3612a9c, 2026-12-29)
- 3612a9c ci: harden dispatch-feedback-status workflow (F-07)
- d2c78a2 fix: escape braces in HTML code blocks for Astro release sync
- 65623a3 chore: untrack dist build outputs and add pull_request CI
- 3bb1433 ci: add dispatch-feedback-status workflow
- f78de78 chore: commit pending local build and workspace updates
- 9fb8347 fix(mobile-ui): adopt uiTheme, uiDebug, and mobile-ergonomic-ui fixes
- 3eba534 feat: wire cross-project feedback widget and live debug telemetry (gdpr-compliant-analytics)

</details>
