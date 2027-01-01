---
title: Alibi Architect
date: 2026-12-31
summary: A simulation tool designed to help players fabricate coherent alibis for mystery investigations.
type: tool
tags:
  - game
  - prototype
  - tool
---

I built Alibi Architect to solve a specific problem in investigative narrative games: keeping track of timeline inconsistencies. It functions as a logic board where you map out movements, witness accounts, and contradictory evidence to ensure a cover story holds up under pressure.

The core loop involves plotting key events on a modular timeline and flagging conflicts between suspect statements. If a witness claims they were at the station at 4:00 PM, but the evidence board shows them at the library, the tool highlights the discrepancy.

## Technical Approach

*   **TypeScript & Vite:** I opted for a lightweight Vite setup to keep the interface snappy, as the UI requires constant drag-and-drop interactions for moving event nodes.
*   **Reactive State:** Used a centralized state object to manage the relationship between "Truth" and "Fabrication" layers. The tool cross-references these layers in real-time to generate validity scores for your alibi.
*   **Component-based UI:** Built with modular components that allow for expandable event nodes, making it easy to nest sub-details within a single hour-long block of time.

This project was a quick exploration into how narrative design tools can be turned into player-facing mechanics. It’s not just a notepad; it's a structural stress test for your lies.

[Play Alibi Architect →](/alibi-architect)
