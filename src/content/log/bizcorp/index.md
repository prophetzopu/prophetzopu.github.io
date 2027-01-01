---
title: Bizcorp
date: 2026-12-16
updated: 2026-12-29
summary: I built Bizcorp, a corporate survival RPG where you navigate the brutal landscape of layoffs and office politics.
type: game
tags:
  - game
  - rpg
  - prototype
---

I built Bizcorp as a corporate survival RPG focused on navigating the brutal landscape of office politics and sudden layoffs. The core loop revolves around balancing shifting metrics, managing scarce resources, and trying to outlast the corporate restructuring cycle before the axe falls.

Here is what I put together for this release:

## Features & Mechanics

* **Corporate Survival Loop:** Make high-stakes decisions under pressure that directly impact your job security and daily standing in the company.
* **Resource Management:** Balance energy, productivity, and political capital to survive each review cycle.
* **Dynamic Scenarios:** Face randomized corporate events ranging from surprise performance reviews to restructuring memos.

## Technical Choices

* Built as a lightweight web prototype focused on quick state transitions and reactive UI updates.
* Structured data models to easily scale upcoming event chains and corporate penalty systems.

[Play Bizcorp →](/bizcorp)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@3943b42 -->
### site-latest (3943b42, 2026-12-29)
- 3943b42 feat(feedback): add App Check recaptcha-key to feedback-widget
- 5dc1f6b ci: harden dispatch-feedback-status workflow (F-07)
- f1389ef ci: add pull_request build check workflow
- e57d7c5 ci: add dispatch-feedback-status workflow
- 8da1a9a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- cda95da feat: wire cross-project feedback widget and live debug telemetry (bizcorp)
- d8cdf75 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 38612bb feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@5dc1f6b -->
### site-latest (5dc1f6b, 2026-12-29)
- 5dc1f6b ci: harden dispatch-feedback-status workflow (F-07)
- f1389ef ci: add pull_request build check workflow
- e57d7c5 ci: add dispatch-feedback-status workflow
- 8da1a9a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- cda95da feat: wire cross-project feedback widget and live debug telemetry (bizcorp)
- d8cdf75 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 38612bb feat(ios): add bespoke app icon (public/icon.svg)
- 92c2c9f chore: add .antigravityignore


<!-- release-note:site-latest@f1389ef -->
### site-latest (f1389ef, 2026-12-29)
- f1389ef ci: add pull_request build check workflow
- e57d7c5 ci: add dispatch-feedback-status workflow
- 8da1a9a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- cda95da feat: wire cross-project feedback widget and live debug telemetry (bizcorp)
- d8cdf75 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 38612bb feat(ios): add bespoke app icon (public/icon.svg)
- 92c2c9f chore: add .antigravityignore
- 693862e build: bundle and minify JS with esbuild for CI obfuscation


<!-- release-note:site-latest@e57d7c5 -->
### site-latest (e57d7c5, 2026-12-29)
- e57d7c5 ci: add dispatch-feedback-status workflow
- 8da1a9a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- cda95da feat: wire cross-project feedback widget and live debug telemetry (bizcorp)
- d8cdf75 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 38612bb feat(ios): add bespoke app icon (public/icon.svg)
- 92c2c9f chore: add .antigravityignore
- 693862e build: bundle and minify JS with esbuild for CI obfuscation
- 1afed29 fix(ui,world): preserve intro modal scroll on perk/tie change and stop tables/props from occluding NPCs


<!-- release-note:site-latest@8da1a9a -->
### site-latest (8da1a9a, 2026-12-28)
- 8da1a9a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- cda95da feat: wire cross-project feedback widget and live debug telemetry (bizcorp)
- d8cdf75 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 38612bb feat(ios): add bespoke app icon (public/icon.svg)
- 92c2c9f chore: add .antigravityignore
- 693862e build: bundle and minify JS with esbuild for CI obfuscation
- 1afed29 fix(ui,world): preserve intro modal scroll on perk/tie change and stop tables/props from occluding NPCs
- 5957c5a chore: verify rolling main release pipeline


<!-- release-note:site-latest@cda95da -->
### site-latest (cda95da, 2026-12-28)
- cda95da feat: wire cross-project feedback widget and live debug telemetry (bizcorp)
- d8cdf75 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 38612bb feat(ios): add bespoke app icon (public/icon.svg)
- 92c2c9f chore: add .antigravityignore
- 693862e build: bundle and minify JS with esbuild for CI obfuscation
- 1afed29 fix(ui,world): preserve intro modal scroll on perk/tie change and stop tables/props from occluding NPCs
- 5957c5a chore: verify rolling main release pipeline


<!-- release-note:site-latest@d8cdf75 -->
### site-latest (d8cdf75, 2026-12-21)
- d8cdf75 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 38612bb feat(ios): add bespoke app icon (public/icon.svg)
- 92c2c9f chore: add .antigravityignore
- 693862e build: bundle and minify JS with esbuild for CI obfuscation
- 1afed29 fix(ui,world): preserve intro modal scroll on perk/tie change and stop tables/props from occluding NPCs
- 5957c5a chore: verify rolling main release pipeline

<!-- release-note:v2026.12.19-ab05724 -->
### v2026.12.19-ab05724 (2026-12-19)
- ab05724 ci: standardize on main with rolling site-latest release workflow [skip ci]
<!-- release-note:v1.0.2 -->
### v1.0.2 (2026-12-17)
- 79eeefa chore: bump version to 1.0.2

</details>
