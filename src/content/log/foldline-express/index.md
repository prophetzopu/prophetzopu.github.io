---
title: Foldline Express
date: 2026-12-31
updated: 2026-12-31
summary: A paper-folding puzzle game featuring a custom Three.js shader for realistic geometry manipulation.
type: game
tags:
  - game
  - threejs
  - prototype
---

I built Foldline Express as a puzzle game centered on the satisfying, tactile act of folding digital paper. The core loop requires players to manipulate sheets along defined crease lines to match specific silhouettes within a move limit, balancing spatial reasoning with precise geometric alignment.

## Technical Implementation

The project relies heavily on custom WebGL logic to handle the mesh deformation. Rather than using standard animation libraries, I implemented a custom folding shader in Three.js to handle the vertex offsets during the fold transition.

*   **Folding Shader:** Calculates the fold angle based on a uniform, rotating the mesh vertices around an arbitrary axis while maintaining mesh integrity.
*   **Tear-tabs:** A mechanic allowing players to remove excess paper segments, which forces a recalculation of the available folding surface.
*   **Campaign Logic:** 40 levels that progress from simple orthogonal folds to complex, multi-axis geometry puzzles.
*   **PWA Support:** The game is fully offline-capable, storing progress locally via IndexedDB, which makes it reliable for browser-based play on mobile devices.

## The Creator Tool

To speed up level design, I built an internal editor that allows me to draw crease lines directly onto a flat plane and export the coordinate data as JSON. This meant I could iterate on the level progression quickly, testing how different crease patterns impacted the difficulty of the 40-level campaign. 

It was a challenge to get the folding shader to behave consistently across different resolutions, but by normalizing the crease vector math, the paper behaves predictably even when the viewport is resized.

[Play Foldline Express →](/foldline-express)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@a8f3b0c -->
### site-latest (a8f3b0c, 2026-12-31)
- a8f3b0c fix(render): 2x supersample postcard textures and boost glowing fold edges

</details>
