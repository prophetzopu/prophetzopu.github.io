---
title: Heartrate Calculator
date: 2026-12-20
updated: 2026-12-29
summary: I built a lightweight heartrate calculator to quickly compute target training zones and resting heartrates without bloated fitness apps.
type: tool
tags:
  - tool
  - site
---

I built a heartrate calculator when I got tired of opening heavy fitness sites just to check my target training zones. The core loop is simple: input your age and resting heartrate, and the app instantly computes your maximum heartrate and standard training zones using the Karvonen formula.

Here is what went into the initial build:

* **Vanilla JavaScript & HTML:** Kept the frontend minimal with zero framework bloat so it loads instantly.
* **esbuild Pipeline:** Used a fast build script to bundle assets cleanly for the static site deployment.
* **Instant Calculation:** All math runs in real-time on input change without page reloads.

[Play Heartrate Calculator →](/heartrate-calculator)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@d7e931c -->
### site-latest (d7e931c, 2026-12-29)
- d7e931c feat(feedback): add App Check recaptcha-key to feedback-widget
- 16e564d ci: harden dispatch-feedback-status workflow (F-07)
- 30e1d0c ci: add pull_request build check workflow
- 81a7128 ci: add dispatch-feedback-status workflow
- f609557 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a3eb421 feat: wire cross-project feedback widget and live debug telemetry (heartrate-calculator)
- 7719d78 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 36e9582 feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@16e564d -->
### site-latest (16e564d, 2026-12-29)
- 16e564d ci: harden dispatch-feedback-status workflow (F-07)
- 30e1d0c ci: add pull_request build check workflow
- 81a7128 ci: add dispatch-feedback-status workflow
- f609557 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a3eb421 feat: wire cross-project feedback widget and live debug telemetry (heartrate-calculator)
- 7719d78 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 36e9582 feat(ios): add bespoke app icon (public/icon.svg)
- 711d455 chore: add .antigravityignore


<!-- release-note:site-latest@30e1d0c -->
### site-latest (30e1d0c, 2026-12-29)
- 30e1d0c ci: add pull_request build check workflow
- 81a7128 ci: add dispatch-feedback-status workflow
- f609557 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a3eb421 feat: wire cross-project feedback widget and live debug telemetry (heartrate-calculator)
- 7719d78 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 36e9582 feat(ios): add bespoke app icon (public/icon.svg)
- 711d455 chore: add .antigravityignore
- f48643a chore: normalize LF line endings


<!-- release-note:site-latest@81a7128 -->
### site-latest (81a7128, 2026-12-29)
- 81a7128 ci: add dispatch-feedback-status workflow
- f609557 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a3eb421 feat: wire cross-project feedback widget and live debug telemetry (heartrate-calculator)
- 7719d78 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 36e9582 feat(ios): add bespoke app icon (public/icon.svg)
- 711d455 chore: add .antigravityignore
- f48643a chore: normalize LF line endings


<!-- release-note:site-latest@f609557 -->
### site-latest (f609557, 2026-12-28)
- f609557 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a3eb421 feat: wire cross-project feedback widget and live debug telemetry (heartrate-calculator)
- 7719d78 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 36e9582 feat(ios): add bespoke app icon (public/icon.svg)
- 711d455 chore: add .antigravityignore
- f48643a chore: normalize LF line endings


<!-- release-note:site-latest@7719d78 -->
### site-latest (7719d78, 2026-12-21)
- 7719d78 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 36e9582 feat(ios): add bespoke app icon (public/icon.svg)
- 711d455 chore: add .antigravityignore
- f48643a chore: normalize LF line endings


<!-- release-note:site-latest@f48643a -->
### site-latest (f48643a, 2026-12-20)
- f48643a chore: normalize LF line endings

</details>
