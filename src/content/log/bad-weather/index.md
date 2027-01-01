---
title: Bad Weather — Build & Deploy
date: 2026-12-10
updated: 2026-12-31
summary: A 3D storm-god sandbox where you pilot a storm cloud, chain elemental weather powers, and wreck (or defend) a tiny city.
type: game
tags:
  - game
  - threejs
  - prototype
  - ai
---

Built and deployed **Bad Weather**, a 3D weather-chaos prototype made with Three.js. You play as the storm cloud itself: drift over a little city, pick a power, and see how much trouble you can cause.

It has three modes:

- **City Rampage** — complete escalating destruction objectives across rounds
- **Storm Defense** — protect the Stronghold from waves of Umbrella Troopers, Rod Bots, and Siege Dozers
- **Free Sandbox** — no cooldown pressure, just experiment with combos

The fun bit is the elemental combo system: rain sets up chain lightning, fire plus tornado makes a firenado, wind fans flames, and soaking metal enemies before zapping them actually matters. It's a fast prototype, but there's already a real "one more round" loop in it.

[Play Bad Weather →](/bad-weather)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@de9a19c -->
### site-latest (de9a19c, 2026-12-31)
- de9a19c fix: [bad-weather] The game should support swipe gestures to control the d... (#2)
- ec14ba2 fix: [bad-weather] The user reports that when playing on an iPhone in land... (#1)
- aca5bcf feat(feedback): add App Check recaptcha-key to feedback-widget
- 639d8ea ci: harden dispatch-feedback-status workflow (F-07)
- 7d023e8 ci: add pull_request build check workflow
- 8419d4b ci: add dispatch-feedback-status workflow
- 0aa9159 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a5550d0 feat: wire cross-project feedback widget and live debug telemetry (bad-weather)


<!-- release-note:site-latest@ec14ba2 -->
### site-latest (ec14ba2, 2026-12-31)
- ec14ba2 fix: [bad-weather] The user reports that when playing on an iPhone in land... (#1)
- aca5bcf feat(feedback): add App Check recaptcha-key to feedback-widget
- 639d8ea ci: harden dispatch-feedback-status workflow (F-07)
- 7d023e8 ci: add pull_request build check workflow
- 8419d4b ci: add dispatch-feedback-status workflow
- 0aa9159 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a5550d0 feat: wire cross-project feedback widget and live debug telemetry (bad-weather)
- 8248308 ci: target tier-small self-hosted runner [skip ci]


<!-- release-note:site-latest@aca5bcf -->
### site-latest (aca5bcf, 2026-12-29)
- aca5bcf feat(feedback): add App Check recaptcha-key to feedback-widget
- 639d8ea ci: harden dispatch-feedback-status workflow (F-07)
- 7d023e8 ci: add pull_request build check workflow
- 8419d4b ci: add dispatch-feedback-status workflow
- 0aa9159 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a5550d0 feat: wire cross-project feedback widget and live debug telemetry (bad-weather)
- 8248308 ci: target tier-small self-hosted runner [skip ci]
- c721988 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@639d8ea -->
### site-latest (639d8ea, 2026-12-29)
- 639d8ea ci: harden dispatch-feedback-status workflow (F-07)
- 7d023e8 ci: add pull_request build check workflow
- 8419d4b ci: add dispatch-feedback-status workflow
- 0aa9159 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a5550d0 feat: wire cross-project feedback widget and live debug telemetry (bad-weather)
- 8248308 ci: target tier-small self-hosted runner [skip ci]
- c721988 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d940e28 feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@7d023e8 -->
### site-latest (7d023e8, 2026-12-29)
- 7d023e8 ci: add pull_request build check workflow
- 8419d4b ci: add dispatch-feedback-status workflow
- 0aa9159 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a5550d0 feat: wire cross-project feedback widget and live debug telemetry (bad-weather)
- 8248308 ci: target tier-small self-hosted runner [skip ci]
- c721988 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d940e28 feat(ios): add bespoke app icon (public/icon.svg)
- 846e610 chore: add .antigravityignore


<!-- release-note:site-latest@8419d4b -->
### site-latest (8419d4b, 2026-12-29)
- 8419d4b ci: add dispatch-feedback-status workflow
- 0aa9159 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a5550d0 feat: wire cross-project feedback widget and live debug telemetry (bad-weather)
- 8248308 ci: target tier-small self-hosted runner [skip ci]
- c721988 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d940e28 feat(ios): add bespoke app icon (public/icon.svg)
- 846e610 chore: add .antigravityignore
- 51da2a3 ci: target tier-large self-hosted runner [skip ci]


<!-- release-note:site-latest@0aa9159 -->
### site-latest (0aa9159, 2026-12-28)
- 0aa9159 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- a5550d0 feat: wire cross-project feedback widget and live debug telemetry (bad-weather)
- 8248308 ci: target tier-small self-hosted runner [skip ci]
- c721988 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d940e28 feat(ios): add bespoke app icon (public/icon.svg)
- 846e610 chore: add .antigravityignore
- 51da2a3 ci: target tier-large self-hosted runner [skip ci]
- 36321a3 build: bundle and minify JS with esbuild for CI obfuscation


<!-- release-note:site-latest@c721988 -->
### site-latest (c721988, 2026-12-21)
- c721988 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- d940e28 feat(ios): add bespoke app icon (public/icon.svg)
- 846e610 chore: add .antigravityignore
- 51da2a3 ci: target tier-large self-hosted runner [skip ci]
- 36321a3 build: bundle and minify JS with esbuild for CI obfuscation


<!-- release-note:site-latest@d940e28 -->
### site-latest (d940e28, 2026-12-21)
- d940e28 feat(ios): add bespoke app icon (public/icon.svg)
- 846e610 chore: add .antigravityignore
- 51da2a3 ci: target tier-large self-hosted runner [skip ci]
- 36321a3 build: bundle and minify JS with esbuild for CI obfuscation


<!-- release-note:site-latest@846e610 -->
### site-latest (846e610, 2026-12-21)
- 846e610 chore: add .antigravityignore
- 51da2a3 ci: target tier-large self-hosted runner [skip ci]
- 36321a3 build: bundle and minify JS with esbuild for CI obfuscation

<!-- release-note:v1.0.1 -->
### v1.0.1 (2026-12-17)
- cfab85b Bump version to 1.0.1
<!-- release-note:v1.0.0 -->
### v1.0.0 (2026-12-16)
- 19db074 Update Bad Weather game visuals, models, shaders, and UI
- 540ced4 ci: add site release workflow
- a07ae5d ci: add site release workflow
- d1cc46e Initial commit: Bad Weather 3D Three.js game and distributable build

</details>
