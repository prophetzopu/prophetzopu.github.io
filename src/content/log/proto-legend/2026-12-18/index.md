---
title: Proto Legend
date: 2026-12-18
summary: I built Proto Legend to experiment with rapid prototyping mechanics and classic action-adventure systems.
type: game
tags:
  - game
  - game-dev
  - prototype
  - action
versionOf: proto-legend
---

I built Proto Legend as an experimental testbed for classic action-adventure gameplay loops and rapid prototyping. The core loop revolves around navigating grid-based environments, interacting with dynamic entities, and testing responsive input handling for tight combat encounters.

Since the project needed to remain lightweight and easily accessible directly in the browser, I focused on a clean, modular architecture that keeps rendering separate from game state logic. 

Notable technical choices include:
- A custom state machine for handling entity transitions and combat states reliably.
- Optimized rendering loops to ensure smooth performance across desktop and mobile browsers.
- Modular asset management for quick swapping of sprites, maps, and audio cues during rapid iteration.

[Play Proto Legend →](/proto-legend)

## Changelog

<!-- release-note:v0.1.3 -->
### v0.1.3 (2026-12-18)
- 8c22b91 chore: bump version to 0.1.3
- 6a519df Declutter in-game HUD and collapse non-essential controls
