---
title: Robot Butcher
date: 2026-12-18
summary: I built a fast-paced action prototype focused on precision slicing mechanics.
type: game
tags:
  - game
  - action
  - prototype
versionOf: robot-butcher
---

I built Robot Butcher as a focused prototype to explore precision slicing mechanics and fast-paced arcade action. The core loop revolves around dismantling mechanical targets under tight time pressure, requiring accurate inputs and quick positioning to maximize your score before the timer runs out.

Here are the key features and technical choices that went into the build:

* **Direct Canvas Rendering:** Uses the HTML5 Canvas API for low-latency feedback during high-speed slicing inputs.
* **Arcade Scoring System:** Rewards consecutive clean cuts and speed over raw button-mashing.
* **Lightweight Architecture:** Built as a standalone client-side module with zero external dependencies to keep load times instant.

[Play Robot Butcher →](/robot-butcher)

## Changelog


<!-- release-note:v1.0.5 -->
### v1.0.5 (2026-12-18)
- a717546 fix(vn): isolate stage from HUD chrome, refine mobile UI, bump to 1.0.5
<!-- release-note:v1.0.4 -->
### v1.0.4 (2026-12-18)
- 973eb51 fix(vn): output compiled JS to app/ so site gitignore does not omit dist/
