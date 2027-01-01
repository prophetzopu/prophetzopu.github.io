---
title: Kintsugi Clockwork — Build & Deploy
date: 2026-12-31
summary: I built a modular puzzle game where players reconstruct shattered timepieces through daily rhythmic challenges.
type: game
tags:
  - game
  - game-dev
  - prototype
---

Kintsugi Clockwork is a puzzle game focused on the aesthetic of imperfection and repair. The core loop involves taking a shattered, non-functional timepiece and meticulously reassembling its gears and springs to restore its rhythmic function.

I designed the game to be modular, focusing on the tactile feeling of aligning brass components and the auditory feedback of a clock ticking back to life.

## Core Features
* **Twenty-five Unique Timepieces:** Each clock features a distinct internal mechanism, requiring a different approach to assembly and tension balancing.
* **Daily Challenge Mode:** A procedurally influenced "shatter" event generates a unique puzzle every 24 hours, ensuring that no two sessions are identical.
* **Modular Engine:** The game logic is built around a decoupled component system, allowing me to swap gear types and escapement mechanisms without rewriting the base engine.

## Technical Implementation
* **State Management:** I opted for a granular event-driven system to track the health of each gear connection, preventing "deadlock" states during assembly.
* **Physics Approximation:** Rather than a heavy physics engine, I used a custom constraint-based solver to handle the interaction between interlocking gears. 
* **Asset Handling:** All timepiece geometries are generated via procedural sprites to keep the site footprint small and performance stable on mobile browsers.

The challenge was balancing the visual clutter of the shattered pieces with the clear logic required to solve the puzzle. By using distinct color coding for different metal types, I managed to keep the complexity manageable while maintaining the "gold-repaired" aesthetic.

[Play Kintsugi Clockwork →](/kintsugi-clockwork)
