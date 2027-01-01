---
title: Flyborg — Build & Deploy
date: 2026-06-20
updated: 2026-12-29
summary: A dark absurdist cyberpunk bullet-hell game about a cybernetic fly purging biological deviants (frogs) from the marsh.
type: game
tags:
  - game-dev
  - phaser
  - typescript
---

Built Flyborg — a dark absurdist cyberpunk bullet-hell game made with Phaser 3 and TypeScript.

The player controls the Flyborg, a cybernetic enforcer of the "Fly Overlords," encased in a Cerebro-Robe. Your mission: purge biological deviants (frogs) from the marsh and collect biomass (flies) to upgrade your arsenal.

**Core loop:** Collect flies → fill the biomass meter → spawn the Prime Deviant (boss) → defeat it → choose an upgrade → repeat with increasing difficulty.

**4 weapons (Hardware):**
- DAGGERS — rapid-fire projectile in your facing direction
- LIGHTNING — auto-targets nearest enemies, chains between targets
- FIRE — radial burst of particles, burns through bushes
- POISON — cone spread of toxic particles

**9 upgrades** unlockable after each boss kill (choose 1 of 3 cards): Aero Module (faster movement), Toxin Module (poison trail), Rapid Fire, Volley, Plating, Inferno, Chain Lightning, Overcharge, and Magnet Module.

**Boss mechanics:** Each Prime Deviant has a random vulnerability to one power type — you must figure out which weapon works and switch to it. Bosses scale in health with each encounter.

**Controls:**
- Desktop: WASD/Arrow keys to move, SPACE/click to attack, 1-4 to switch weapons, ESC to pause
- Mobile: Joystick (hold-drag), tap to attack, color-coded weapon buttons, pause button

**Technical highlights:**
- All textures procedurally generated via Phaser's Graphics API — zero external image assets
- All audio synthesized in real-time via Web Audio API oscillators — no audio files
- 8 scenes: Preloader, Loading, Story, MainMenu, Game, UI (HUD overlay), Pause, Upgrade (card selection)
- 2000x2000 pixel world with trees, bushes, and physics collisions
- Mobile-first design with joystick and tap controls

Built with Vite + TypeScript. Version 0.1.0.

[Play Flyborg →](/flyborg)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@ce7f0c1 -->
### site-latest (ce7f0c1, 2026-12-29)
- ce7f0c1 feat(feedback): add App Check recaptcha-key to feedback-widget
- c314d5b ci: harden dispatch-feedback-status workflow (F-07)
- 01b5de0 ci: add pull_request build check workflow
- df48d2b ci: update dispatch-feedback-status workflow for repo-level secret
- 87d5e4a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 5d0ab25 feat: wire cross-project feedback widget and live debug telemetry (flyborg)
- 071b51e Fix dispatch target repo slug to prophet-zopu/feedback-system
- 871eafb ci: add dispatch-feedback-status workflow


<!-- release-note:site-latest@c314d5b -->
### site-latest (c314d5b, 2026-12-29)
- c314d5b ci: harden dispatch-feedback-status workflow (F-07)
- 01b5de0 ci: add pull_request build check workflow
- df48d2b ci: update dispatch-feedback-status workflow for repo-level secret
- 87d5e4a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 5d0ab25 feat: wire cross-project feedback widget and live debug telemetry (flyborg)
- 071b51e Fix dispatch target repo slug to prophet-zopu/feedback-system
- 871eafb ci: add dispatch-feedback-status workflow
- 6ecabb2 ci: target tier-large self-hosted runner [skip ci]


<!-- release-note:site-latest@01b5de0 -->
### site-latest (01b5de0, 2026-12-29)
- 01b5de0 ci: add pull_request build check workflow
- df48d2b ci: update dispatch-feedback-status workflow for repo-level secret
- 87d5e4a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 5d0ab25 feat: wire cross-project feedback widget and live debug telemetry (flyborg)
- 071b51e Fix dispatch target repo slug to prophet-zopu/feedback-system
- 871eafb ci: add dispatch-feedback-status workflow
- 6ecabb2 ci: target tier-large self-hosted runner [skip ci]
- 3ff156a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@df48d2b -->
### site-latest (df48d2b, 2026-12-29)
- df48d2b ci: update dispatch-feedback-status workflow for repo-level secret
- 87d5e4a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 5d0ab25 feat: wire cross-project feedback widget and live debug telemetry (flyborg)
- 071b51e Fix dispatch target repo slug to prophet-zopu/feedback-system
- 871eafb ci: add dispatch-feedback-status workflow
- 6ecabb2 ci: target tier-large self-hosted runner [skip ci]
- 3ff156a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@87d5e4a -->
### site-latest (87d5e4a, 2026-12-28)
- 87d5e4a fix(mobile-ui): remediate mobile-ergonomic-ui audit violations
- 5d0ab25 feat: wire cross-project feedback widget and live debug telemetry (flyborg)
- 071b51e Fix dispatch target repo slug to prophet-zopu/feedback-system
- 871eafb ci: add dispatch-feedback-status workflow
- 6ecabb2 ci: target tier-large self-hosted runner [skip ci]
- 3ff156a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps


<!-- release-note:site-latest@3ff156a -->
### site-latest (3ff156a, 2026-12-21)
- 3ff156a Audit and fix Mobile Thumb-Ergonomic UI Look-Dev Spec gaps

</details>
