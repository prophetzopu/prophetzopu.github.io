---
title: Heartrate Calculator
date: 2026-12-20
updated: 2026-12-20
summary: I built a lightweight heartrate calculator to quickly compute target training zones and resting heartrates without bloated fitness apps.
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

<!-- release-note:site-latest@f48643a -->
### site-latest (f48643a, 2026-12-20)
- f48643a chore: normalize LF line endings

</details>
