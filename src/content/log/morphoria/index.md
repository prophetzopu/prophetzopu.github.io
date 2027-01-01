---
title: Morphoria
date: 2026-12-20
updated: 2026-12-29
summary: Explore 3D creature previews and a quick arcade selector built for mobile-friendly interactive play.
type: game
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

<!-- release-note:site-latest@31e41b2 -->
### site-latest (31e41b2, 2026-12-29)
- 31e41b2 feat(feedback): add App Check recaptcha-key to feedback-widget
- 6259114 ci: harden dispatch-feedback-status workflow (F-07)
- 1c9345a ci(security): pin reusable-pr-drafter SHA, set permissions, pass explicit secrets
- 7618c7a ci: add pull_request build check workflow
- 10988a8 ci: update dispatch-feedback-status workflow for repo-level secret
- 625a078 feat(title): add hero art, multi-stage 3D preview, and persisted high scores (fixes #23)
- 54b42d5 feat(editor): show spendable DNA budget and deduct/refund part costs (fixes #26)
- 521bd7d fix(stage1): clarify Tier 3 Fossil Relic requirement and add First Breath waypoint (fixes #7)


<!-- release-note:site-latest@6259114 -->
### site-latest (6259114, 2026-12-29)
- 6259114 ci: harden dispatch-feedback-status workflow (F-07)
- 1c9345a ci(security): pin reusable-pr-drafter SHA, set permissions, pass explicit secrets
- 7618c7a ci: add pull_request build check workflow
- 10988a8 ci: update dispatch-feedback-status workflow for repo-level secret
- 625a078 feat(title): add hero art, multi-stage 3D preview, and persisted high scores (fixes #23)
- 54b42d5 feat(editor): show spendable DNA budget and deduct/refund part costs (fixes #26)
- 521bd7d fix(stage1): clarify Tier 3 Fossil Relic requirement and add First Breath waypoint (fixes #7)
- c397494 fix(stage1): reset per-tier evolution progress on tier-up while preserving spendable DNA (fixes #27)


<!-- release-note:site-latest@1c9345a -->
### site-latest (1c9345a, 2026-12-29)
- 1c9345a ci(security): pin reusable-pr-drafter SHA, set permissions, pass explicit secrets
- 7618c7a ci: add pull_request build check workflow
- 10988a8 ci: update dispatch-feedback-status workflow for repo-level secret
- 625a078 feat(title): add hero art, multi-stage 3D preview, and persisted high scores (fixes #23)
- 54b42d5 feat(editor): show spendable DNA budget and deduct/refund part costs (fixes #26)
- 521bd7d fix(stage1): clarify Tier 3 Fossil Relic requirement and add First Breath waypoint (fixes #7)
- c397494 fix(stage1): reset per-tier evolution progress on tier-up while preserving spendable DNA (fixes #27)
- 2703934 fix(stage1): add enemy-player collision separation and attack recoil (fixes #8)


<!-- release-note:site-latest@7618c7a -->
### site-latest (7618c7a, 2026-12-29)
- 7618c7a ci: add pull_request build check workflow
- 10988a8 ci: update dispatch-feedback-status workflow for repo-level secret
- 625a078 feat(title): add hero art, multi-stage 3D preview, and persisted high scores (fixes #23)
- 54b42d5 feat(editor): show spendable DNA budget and deduct/refund part costs (fixes #26)
- 521bd7d fix(stage1): clarify Tier 3 Fossil Relic requirement and add First Breath waypoint (fixes #7)
- c397494 fix(stage1): reset per-tier evolution progress on tier-up while preserving spendable DNA (fixes #27)
- 2703934 fix(stage1): add enemy-player collision separation and attack recoil (fixes #8)
- 4c0f070 fix(stage1): add visible Reef Rim boundary and smooth rock/rim collision (fixes #5)


<!-- release-note:site-latest@10988a8 -->
### site-latest (10988a8, 2026-12-29)
- 10988a8 ci: update dispatch-feedback-status workflow for repo-level secret
- 625a078 feat(title): add hero art, multi-stage 3D preview, and persisted high scores (fixes #23)
- 54b42d5 feat(editor): show spendable DNA budget and deduct/refund part costs (fixes #26)
- 521bd7d fix(stage1): clarify Tier 3 Fossil Relic requirement and add First Breath waypoint (fixes #7)
- c397494 fix(stage1): reset per-tier evolution progress on tier-up while preserving spendable DNA (fixes #27)
- 2703934 fix(stage1): add enemy-player collision separation and attack recoil (fixes #8)
- 4c0f070 fix(stage1): add visible Reef Rim boundary and smooth rock/rim collision (fixes #5)
- d3af2f9 feat(stage1): add pinch, wheel, and keyboard camera zoom in Tide Pool (fixes #4)


<!-- release-note:site-latest@625a078 -->
### site-latest (625a078, 2026-12-29)
- 625a078 feat(title): add hero art, multi-stage 3D preview, and persisted high scores (fixes #23)
- 54b42d5 feat(editor): show spendable DNA budget and deduct/refund part costs (fixes #26)
- 521bd7d fix(stage1): clarify Tier 3 Fossil Relic requirement and add First Breath waypoint (fixes #7)
- c397494 fix(stage1): reset per-tier evolution progress on tier-up while preserving spendable DNA (fixes #27)
- 2703934 fix(stage1): add enemy-player collision separation and attack recoil (fixes #8)
- 4c0f070 fix(stage1): add visible Reef Rim boundary and smooth rock/rim collision (fixes #5)
- d3af2f9 feat(stage1): add pinch, wheel, and keyboard camera zoom in Tide Pool (fixes #4)
- 4a9243f fix: enforce editor organ/complexity limits and ignore widget keyboard events (fixes #1)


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
