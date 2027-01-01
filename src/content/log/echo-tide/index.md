---
title: Echo Tide
date: 2026-12-31
updated: 2026-12-31
summary: Echo Tide is a minimalist web-based experience focused on rhythmic navigation through an abstract, shifting environment.
type: game
tags:
  - game
  - typescript
  - canvas
---

I built Echo Tide to explore how simple timing mechanics can create a sense of momentum within a constrained visual space. The core loop revolves around moving through a shifting landscape where environmental obstacles pulse in sync with the input, requiring precise rhythm to navigate without resetting.

## Core Features

*   **Rhythmic Movement:** The game environment reacts to player inputs, creating a feedback loop between the tempo of the actions and the speed of the camera.
*   **Procedural Transitions:** The terrain generates dynamically, ensuring that no two runs are identical while maintaining consistent difficulty curves.
*   **Minimalist Aesthetic:** I prioritized high-contrast geometric shapes rendered via Canvas to keep the framerate locked and the focus purely on mechanical execution.

## Technical Choices

*   **TypeScript/Vite:** I opted for a standard TypeScript setup with Vite to minimize bundling overhead and maintain strict type safety during state transitions.
*   **Canvas API:** By avoiding heavy frameworks, I managed to keep the overhead low, allowing for smoother animations during rapid screen-space shifts.
*   **State Management:** The game uses a straightforward tick-based state machine to track player position and object collisions, preventing drift during long play sessions.

[Play Echo Tide →](/echo-tide)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@58f7663 -->
### site-latest (58f7663, 2026-12-31)
- 58f7663 fix(ui): add svg favicon link and stack FPS cap segmented row on mobile

</details>
