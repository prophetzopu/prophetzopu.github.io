---
title: The Corn Bandit
date: 2026-12-18
updated: 2026-12-18
summary: I built a local Node.js application powered by the Gemini API to run the core interactive loop.
tags:
  - ai
  - prototype
  - tool
---

I built The Corn Bandit, a local application powered by the Gemini API that sets up an interactive loop right in your local environment. 

## Features & Technical Choices

- **Local Node.js Runtime:** Built to run directly on your machine with standard npm dependency management.
- **Gemini API Integration:** Uses secure environment configuration (`.env.local`) to hook up your `GEMINI_API_KEY` for live generation and logic.
- **Quick Development Loop:** Set up with standard local dev scripts for fast iteration and testing.

[Play The Corn Bandit →](/the-corn-bandit)

## Changelog

<!-- release-note:v2026.12.18-adc13c5 -->
### v2026.12.18-adc13c5 (2026-12-18)
- adc13c5 chore: fix esbuild peer dep and bump version to 0.0.4
