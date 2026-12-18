---
title: Hearthcraft — Build & Deploy
date: 2026-12-15
updated: 2026-12-18
summary: I built a physics-driven destruction and construction simulator featuring dynamic debris and multi-floor architecture.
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

## Changelog



<!-- release-note:v0.2.3 -->
### v0.2.3 (2026-12-18)
- 2bb986c chore: bump version to 0.2.3
<!-- release-note:v0.2.1 -->
### v0.2.1 (2026-12-17)
- 1e9a5c5 chore: bump version to 0.2.1
<!-- release-note:v0.2.0 -->
### v0.2.0 (2026-12-16)
- d180dbf feat: fix bugs, add window/outlet/railing polish, physics drag, and Story Mode (v0.2.0)
