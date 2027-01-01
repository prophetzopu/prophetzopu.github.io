---
title: Threadbare — Build & Deploy
date: 2026-12-31
summary: I built a mobile-first stealth game prototype focused on resource management and tight movement mechanics.
type: game
tags:
  - game-dev
  - prototype
  - stealth
---

Threadbare is a tactical stealth prototype where the core loop centers on scavenging through limited-visibility environments while managing a decaying light source. The goal is to move from start to finish without triggering proximity-based AI alerts, using shadows as your primary tool for navigation.

I built this using Vite and TypeScript to ensure a fast, responsive loop during mobile testing. The technical foundation focuses on a lightweight grid-based movement system and a line-of-sight check that calculates visibility based on the player's current light radius.

## Core Features
*   **Dynamic Light Decay:** Your visibility decreases over time, forcing a risk-reward loop between staying in darkness to remain hidden and consuming resources to see the path ahead.
*   **Grid-Based Stealth:** Simple input handling that prioritizes tile-based positioning to keep the game playable on touch devices.
*   **Mobile-First UI:** I stripped back the interface to ensure that tap targets are large and the game viewport is optimized for vertical orientation.

## Technical Choices
*   **Vite:** Chose this for the build pipeline because the HMR (Hot Module Replacement) speeds up the iteration cycle on mobile browsers significantly.
*   **TypeScript:** Used to define strict interfaces for AI pathing and state transitions, which helped reduce runtime bugs while prototyping the alert system.
*   **Event-Driven Architecture:** I implemented a custom observer pattern for AI states, keeping the alert logic decoupled from the rendering loop.

[Play Threadbare →](/threadbare)
