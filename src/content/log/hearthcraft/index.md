---
title: Hearthcraft — Build & Deploy
date: 2026-12-15
updated: 2026-12-29
summary: I built a physics-driven destruction and construction simulator featuring dynamic debris and multi-floor architecture.
type: game
tags:
  - game-dev
  - threejs
  - prototype
  - typescript
---

I built Hearthcraft to explore physics-driven structural destruction paired with intricate architectural creation. The core loop revolves around designing multi-floor spaces, inspecting detailed environments, and unleashing total demolition where roofs and items shatter into dynamic debris pieces upon impact.

Under the hood, I leaned heavily into high-performance web rendering and physics simulation to keep the destruction visceral without tanking frame rates.

### Key Features & Technical Choices

* **Physics & Destruction Overhaul:** Integrated Rapier WASM for rigid-body simulations, ensuring roofs and items fracture into active dynamic debris rather than vanishing.
* **Wreck-It Destruction Mode:** Preserves real house visuals until an impact actually occurs, making the moment of structural failure much more satisfying.
* **Multi-Floor Navigation:** Implemented complex walk modes with proper stairwell cutouts to allow seamless exploration across multiple levels.
* **Performance Optimization:** Tuned 4K rendering performance with demand-driven shadows to keep the viewport smooth under heavy simulation loads.
* **Interactive Mechanics:** Added hold-to-move and throw interaction mechanics alongside soft-cloth curtain physics for added environmental fidelity.

[Play Hearthcraft →](/hearthcraft)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@e0309fd -->
### site-latest (e0309fd, 2026-12-29)
- e0309fd feat(feedback): add App Check recaptcha-key to feedback-widget
- 0ab1267 ci: harden dispatch-feedback-status workflow (F-07)
- cb9061a chore: untrack generated dist-singlefile outputs
- be0165b ci: add pull_request build check workflow
- d335bd2 ci: add dispatch-feedback-status workflow
- 2d03621 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- e736ecc feat: wire cross-project feedback widget and live debug telemetry (hearthcraft)
- 2b546c8 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@0ab1267 -->
### site-latest (0ab1267, 2026-12-29)
- 0ab1267 ci: harden dispatch-feedback-status workflow (F-07)
- cb9061a chore: untrack generated dist-singlefile outputs
- be0165b ci: add pull_request build check workflow
- d335bd2 ci: add dispatch-feedback-status workflow
- 2d03621 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- e736ecc feat: wire cross-project feedback widget and live debug telemetry (hearthcraft)
- 2b546c8 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- cca0629 feat(ios): add bespoke app icon (public/icon.svg)


<!-- release-note:site-latest@cb9061a -->
### site-latest (cb9061a, 2026-12-29)
- cb9061a chore: untrack generated dist-singlefile outputs
- be0165b ci: add pull_request build check workflow
- d335bd2 ci: add dispatch-feedback-status workflow
- 2d03621 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- e736ecc feat: wire cross-project feedback widget and live debug telemetry (hearthcraft)
- 2b546c8 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- cca0629 feat(ios): add bespoke app icon (public/icon.svg)
- 29eb12a chore: add .antigravityignore


<!-- release-note:site-latest@be0165b -->
### site-latest (be0165b, 2026-12-29)
- be0165b ci: add pull_request build check workflow
- d335bd2 ci: add dispatch-feedback-status workflow
- 2d03621 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- e736ecc feat: wire cross-project feedback widget and live debug telemetry (hearthcraft)
- 2b546c8 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- cca0629 feat(ios): add bespoke app icon (public/icon.svg)
- 29eb12a chore: add .antigravityignore
- 8a28d79 ci: target tier-large self-hosted runner [skip ci]


<!-- release-note:site-latest@d335bd2 -->
### site-latest (d335bd2, 2026-12-29)
- d335bd2 ci: add dispatch-feedback-status workflow
- 2d03621 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- e736ecc feat: wire cross-project feedback widget and live debug telemetry (hearthcraft)
- 2b546c8 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- cca0629 feat(ios): add bespoke app icon (public/icon.svg)
- 29eb12a chore: add .antigravityignore
- 8a28d79 ci: target tier-large self-hosted runner [skip ci]
- 5acf444 fix: repair UTF-8 mojibake comment and normalize LF line endings


<!-- release-note:site-latest@2d03621 -->
### site-latest (2d03621, 2026-12-28)
- 2d03621 fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- e736ecc feat: wire cross-project feedback widget and live debug telemetry (hearthcraft)
- 2b546c8 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- cca0629 feat(ios): add bespoke app icon (public/icon.svg)
- 29eb12a chore: add .antigravityignore
- 8a28d79 ci: target tier-large self-hosted runner [skip ci]
- 5acf444 fix: repair UTF-8 mojibake comment and normalize LF line endings
- 0fd7262 feat: add configurable frame rate limit (default 60 FPS)


<!-- release-note:site-latest@2b546c8 -->
### site-latest (2b546c8, 2026-12-21)
- 2b546c8 Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps
- cca0629 feat(ios): add bespoke app icon (public/icon.svg)
- 29eb12a chore: add .antigravityignore
- 8a28d79 ci: target tier-large self-hosted runner [skip ci]
- 5acf444 fix: repair UTF-8 mojibake comment and normalize LF line endings
- 0fd7262 feat: add configurable frame rate limit (default 60 FPS)


<!-- release-note:site-latest@29eb12a -->
### site-latest (29eb12a, 2026-12-21)
- 29eb12a chore: add .antigravityignore
- 8a28d79 ci: target tier-large self-hosted runner [skip ci]
- 5acf444 fix: repair UTF-8 mojibake comment and normalize LF line endings
- 0fd7262 feat: add configurable frame rate limit (default 60 FPS)


<!-- release-note:site-latest@5acf444 -->
### site-latest (5acf444, 2026-12-20)
- 5acf444 fix: repair UTF-8 mojibake comment and normalize LF line endings
- 0fd7262 feat: add configurable frame rate limit (default 60 FPS)


<!-- release-note:site-latest@0fd7262 -->
### site-latest (0fd7262, 2026-12-20)
- 0fd7262 feat: add configurable frame rate limit (default 60 FPS)

<!-- release-note:v0.2.3 -->
### v0.2.3 (2026-12-18)
- 2bb986c chore: bump version to 0.2.3
<!-- release-note:v0.2.2 -->
### v0.2.2 (2026-12-17)
- cba42fb chore: bump version to 0.2.2
- ed69977 test(perf): add performance and 4K rendering guardrail tests (phase 8)
- 02f8400 perf(physics): skip sleeping Rapier steps and cap shattered debris pieces (phase 7)
- d0fc4b9 perf(geometry): cache primitive geometries and merge wall bay layers (phase 3)
- 62e6e12 perf(bundle): lazy-load optional modals/modes and split vendor chunks (phase 6)
- a19ac4b perf(ui): narrow store subscriptions in toolbar, context HUD, item builder (phase 5)
- 8914b88 perf(lighting): cap active point lights per quality preset, memoize fan check (phase 4)
- 1c89af8 perf(materials): share cached standard materials across items (phase 2)
<!-- release-note:v0.2.1 -->
### v0.2.1 (2026-12-17)
- 1e9a5c5 chore: bump version to 0.2.1
<!-- release-note:v0.2.0 -->
### v0.2.0 (2026-12-16)
- d180dbf feat: fix bugs, add window/outlet/railing polish, physics drag, and Story Mode (v0.2.0)

</details>
