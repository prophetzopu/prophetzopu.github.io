---
title: Clutter Deals
date: 2026-12-19
updated: 2026-12-29
summary: I built a cozy-introspective puzzle prototype combining a daily bargain feed with spatial home organization and mindful letting go.
type: game
tags:
  - prototype
  - react
  - typescript
---

I built **Clutter Deals**, a cozy-introspective puzzle and accumulation prototype built with TypeScript, React, Tailwind CSS, and PixiJS v8, backed by a pure headless TypeScript simulation layer. The core loop cycles between acquiring discounted items from a live deal feed and physically arranging them inside your dwelling while navigating the psychological weight of accumulation.

## Core Gameplay

The experience is split into two primary phases designed to test your restraint and spatial layout skills:

- **Deal Feed Phase:** Browse 30 data-driven items across categories like electronics, books, kitchenware, decor, and clothing. Claim discounted deals to send them into your incoming pile, or pass to keep breathing room before ending the day.
- **Clutter & Organization Phase:** Switch between rooms like the Entry & Study and Kitchen Nook. Select items from your pile and place them onto furniture surfaces, rotating items with `R` as needed. 

## Technical Highlights

The application relies on a strict separation between UI rendering and game state rules:

- **Spatial Mechanics:** Fitting placements on preferred surfaces create calm teal pockets, while forcing items over occupied cells triggers crowded terracotta overlaps complete with a tactile wobble animation.
- **The No-Delete Rule:** Items cannot initially be discarded. As accumulation grows, the Inner Work prompt lights up, unlocking mindful donation or passing items along to friends rather than simple deletion.
- **Persistence & Debugging:** State automatically saves to `localStorage`, and a full browser console debug hook (`window.__DEAL_DWELLING_DEBUG__`) exposes methods to jump days, manipulate state, and spawn item bundles instantly.

[Play Clutter Deals →](/clutter-deals)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@78a4898 -->
### site-latest (78a4898, 2026-12-29)
- 78a4898 feat(feedback): add App Check recaptcha-key to feedback-widget
- ac00040 ci: harden dispatch-feedback-status workflow (F-07)
- 0a4f648 ci: add pull_request build check workflow
- eb14451 ci: add dispatch-feedback-status workflow
- 7d55588 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 44c7dd2 feat: wire cross-project feedback widget and live debug telemetry (clutter-deals)
- 8246770 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 80d09b8 feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@ac00040 -->
### site-latest (ac00040, 2026-12-29)
- ac00040 ci: harden dispatch-feedback-status workflow (F-07)
- 0a4f648 ci: add pull_request build check workflow
- eb14451 ci: add dispatch-feedback-status workflow
- 7d55588 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 44c7dd2 feat: wire cross-project feedback widget and live debug telemetry (clutter-deals)
- 8246770 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 80d09b8 feat(ios): add bespoke app icon (public/icon.svg)
- 8b4ce2d chore: add .antigravityignore


<!-- release-note:site-latest@0a4f648 -->
### site-latest (0a4f648, 2026-12-29)
- 0a4f648 ci: add pull_request build check workflow
- eb14451 ci: add dispatch-feedback-status workflow
- 7d55588 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 44c7dd2 feat: wire cross-project feedback widget and live debug telemetry (clutter-deals)
- 8246770 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 80d09b8 feat(ios): add bespoke app icon (public/icon.svg)
- 8b4ce2d chore: add .antigravityignore
- 156b013 ci: target tier-large self-hosted runner [skip ci]


<!-- release-note:site-latest@eb14451 -->
### site-latest (eb14451, 2026-12-29)
- eb14451 ci: add dispatch-feedback-status workflow
- 7d55588 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 44c7dd2 feat: wire cross-project feedback widget and live debug telemetry (clutter-deals)
- 8246770 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 80d09b8 feat(ios): add bespoke app icon (public/icon.svg)
- 8b4ce2d chore: add .antigravityignore
- 156b013 ci: target tier-large self-hosted runner [skip ci]


<!-- release-note:site-latest@7d55588 -->
### site-latest (7d55588, 2026-12-28)
- 7d55588 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 44c7dd2 feat: wire cross-project feedback widget and live debug telemetry (clutter-deals)
- 8246770 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 80d09b8 feat(ios): add bespoke app icon (public/icon.svg)
- 8b4ce2d chore: add .antigravityignore
- 156b013 ci: target tier-large self-hosted runner [skip ci]


<!-- release-note:site-latest@44c7dd2 -->
### site-latest (44c7dd2, 2026-12-28)
- 44c7dd2 feat: wire cross-project feedback widget and live debug telemetry (clutter-deals)
- 8246770 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 80d09b8 feat(ios): add bespoke app icon (public/icon.svg)
- 8b4ce2d chore: add .antigravityignore
- 156b013 ci: target tier-large self-hosted runner [skip ci]


<!-- release-note:site-latest@8246770 -->
### site-latest (8246770, 2026-12-21)
- 8246770 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- 80d09b8 feat(ios): add bespoke app icon (public/icon.svg)
- 8b4ce2d chore: add .antigravityignore
- 156b013 ci: target tier-large self-hosted runner [skip ci]


<!-- release-note:site-latest@80d09b8 -->
### site-latest (80d09b8, 2026-12-21)
- 80d09b8 feat(ios): add bespoke app icon (public/icon.svg)
- 8b4ce2d chore: add .antigravityignore
- 156b013 ci: target tier-large self-hosted runner [skip ci]

</details>
