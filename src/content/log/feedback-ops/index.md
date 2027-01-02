---
title: Feedback Ops — Mobile Operations Dashboard
date: 2026-12-30
updated: 2027-01-02
summary: I built a thumb-ergonomic mobile dashboard to triage project feedback directly from my phone via strict GitHub OAuth.
type: tool
tags:
  - tool
  - site
  - workflow
---

I built Feedback Ops to solve a friction point in my current workflow: managing the `prophet-zopu/feedback-system` while away from a keyboard. When a notification hits my phone, I need to triage issues or merge PRs immediately without sitting down to open a laptop.

This is a mobile-first interface designed for high-latency or on-the-go environments. It bypasses the clunky GitHub mobile UI by offering one-to-two-click actions specifically tuned for the feedback loops I use in my other projects.

## Core Features
*   **Zero-Trust Authentication:** There is no demo mode or local mock data. Access is gated entirely behind a strict GitHub OAuth flow that verifies my identity against the `api.github.com/user` endpoint before rendering a single byte of repository data.
*   **Deep-Link Triage:** The dashboard parses `ntfy` hashes (e.g., `#morphoria#5`) to drop me directly into the context of the feedback item that triggered the alert.
*   **State Control:** I implemented specific shortcuts to toggle `allow-config-edit`, mark draft PRs as ready, squash-merge changes, and manage quarantined feedback statuses.
*   **Thumb-First Ergonomics:** Every control is placed at the bottom of the viewport to accommodate one-handed phone usage.

## Technical Choices
*   **Stateless Proxy:** Because I didn't want to expose client secrets in the browser, I set up a stateless Cloudflare Worker to handle the GitHub OAuth code-exchange. 
*   **Sync Logic:** The app is strictly coupled to the `prophet-zopu/feedback-system` repository. The labels and triage logic are mapped 1:1 with the agent definitions documented in that repository's `AGENTS.md`.
*   **Strict Typing:** I’m using full TypeScript validation for all GitHub API responses to ensure the UI doesn't crash if the underlying feedback schema changes in the main repository.

Managing distributed feedback systems shouldn't require a full desktop environment. This tool effectively turns my phone into a remote control for my project's operational state.

[Play Feedback Ops →](/feedback-ops)

<details class="changelog">
<summary>Changelog</summary>

<!-- release-note:site-latest@415bcc9 -->
### site-latest (415bcc9, 2027-01-02)
- 415bcc9 fix: [feedback-ops] Allow proactive info updates for open feedback items (#9)
- 9c383d2 fix: [feedback-ops] Issue remains in Inbox until manual refresh after merge (#7)
- f22a401 fix: [feedback-ops] Replace agent button with heal action on failed draft PRs (#8)
- 83052ae fix: [feedback-ops] Markdown and HTML comment rendering in descriptions (#2)
- c10537f fix: [feedback-ops] Manual refresh required to update issue list after mer... (#3)
- ae95c4e fix: [feedback-ops] Implement drag-right gesture for merge process (#1)
- d0c3670 feat(ops): add manual Heal controls, Helium thinking selector, and Heal Rate panel
- 6b8ea1a feat(deeplink): support query-param deep links and preserve across OAuth


<!-- release-note:site-latest@9c383d2 -->
### site-latest (9c383d2, 2027-01-02)
- 9c383d2 fix: [feedback-ops] Issue remains in Inbox until manual refresh after merge (#7)
- f22a401 fix: [feedback-ops] Replace agent button with heal action on failed draft PRs (#8)
- 83052ae fix: [feedback-ops] Markdown and HTML comment rendering in descriptions (#2)
- c10537f fix: [feedback-ops] Manual refresh required to update issue list after mer... (#3)
- ae95c4e fix: [feedback-ops] Implement drag-right gesture for merge process (#1)
- d0c3670 feat(ops): add manual Heal controls, Helium thinking selector, and Heal Rate panel
- 6b8ea1a feat(deeplink): support query-param deep links and preserve across OAuth
- 85dc49a feat(quarantine): add quick archive and restore controls


<!-- release-note:site-latest@f22a401 -->
### site-latest (f22a401, 2027-01-02)
- f22a401 fix: [feedback-ops] Replace agent button with heal action on failed draft PRs (#8)
- 83052ae fix: [feedback-ops] Markdown and HTML comment rendering in descriptions (#2)
- c10537f fix: [feedback-ops] Manual refresh required to update issue list after mer... (#3)
- ae95c4e fix: [feedback-ops] Implement drag-right gesture for merge process (#1)
- d0c3670 feat(ops): add manual Heal controls, Helium thinking selector, and Heal Rate panel
- 6b8ea1a feat(deeplink): support query-param deep links and preserve across OAuth
- 85dc49a feat(quarantine): add quick archive and restore controls
- 0575608 feat(ui): surface linked PR conflicts and quick Resolve/Resolving/Cancel button


<!-- release-note:site-latest@83052ae -->
### site-latest (83052ae, 2027-01-01)
- 83052ae fix: [feedback-ops] Markdown and HTML comment rendering in descriptions (#2)
- c10537f fix: [feedback-ops] Manual refresh required to update issue list after mer... (#3)
- ae95c4e fix: [feedback-ops] Implement drag-right gesture for merge process (#1)
- d0c3670 feat(ops): add manual Heal controls, Helium thinking selector, and Heal Rate panel
- 6b8ea1a feat(deeplink): support query-param deep links and preserve across OAuth
- 85dc49a feat(quarantine): add quick archive and restore controls
- 0575608 feat(ui): surface linked PR conflicts and quick Resolve/Resolving/Cancel button
- 98cf55f feat(ops): add private archive viewer, possible-duplicate UI, and sibling navigation


<!-- release-note:site-latest@c10537f -->
### site-latest (c10537f, 2027-01-01)
- c10537f fix: [feedback-ops] Manual refresh required to update issue list after mer... (#3)
- ae95c4e fix: [feedback-ops] Implement drag-right gesture for merge process (#1)
- d0c3670 feat(ops): add manual Heal controls, Helium thinking selector, and Heal Rate panel
- 6b8ea1a feat(deeplink): support query-param deep links and preserve across OAuth
- 85dc49a feat(quarantine): add quick archive and restore controls
- 0575608 feat(ui): surface linked PR conflicts and quick Resolve/Resolving/Cancel button
- 98cf55f feat(ops): add private archive viewer, possible-duplicate UI, and sibling navigation
- 7ce5cda fix(auth): harden fetch receiver, OAuth state recovery, and background resume


<!-- release-note:site-latest@d0c3670 -->
### site-latest (d0c3670, 2027-01-01)
- d0c3670 feat(ops): add manual Heal controls, Helium thinking selector, and Heal Rate panel
- 6b8ea1a feat(deeplink): support query-param deep links and preserve across OAuth
- 85dc49a feat(quarantine): add quick archive and restore controls
- 0575608 feat(ui): surface linked PR conflicts and quick Resolve/Resolving/Cancel button
- 98cf55f feat(ops): add private archive viewer, possible-duplicate UI, and sibling navigation
- 7ce5cda fix(auth): harden fetch receiver, OAuth state recovery, and background resume
- 3255a43 fix(ui): preserve feed scroll position across in-place re-renders
- 96d2b76 feat(ui): add mobile pull-to-refresh on feed scroll


<!-- release-note:site-latest@6b8ea1a -->
### site-latest (6b8ea1a, 2026-12-31)
- 6b8ea1a feat(deeplink): support query-param deep links and preserve across OAuth
- 85dc49a feat(quarantine): add quick archive and restore controls
- 0575608 feat(ui): surface linked PR conflicts and quick Resolve/Resolving/Cancel button
- 98cf55f feat(ops): add private archive viewer, possible-duplicate UI, and sibling navigation
- 7ce5cda fix(auth): harden fetch receiver, OAuth state recovery, and background resume
- 3255a43 fix(ui): preserve feed scroll position across in-place re-renders
- 96d2b76 feat(ui): add mobile pull-to-refresh on feed scroll
- caa2b8c feat(markers): sync word-boundary revival title formatter


<!-- release-note:site-latest@85dc49a -->
### site-latest (85dc49a, 2026-12-31)
- 85dc49a feat(quarantine): add quick archive and restore controls
- 0575608 feat(ui): surface linked PR conflicts and quick Resolve/Resolving/Cancel button
- 98cf55f feat(ops): add private archive viewer, possible-duplicate UI, and sibling navigation
- 7ce5cda fix(auth): harden fetch receiver, OAuth state recovery, and background resume
- 3255a43 fix(ui): preserve feed scroll position across in-place re-renders
- 96d2b76 feat(ui): add mobile pull-to-refresh on feed scroll
- caa2b8c feat(markers): sync word-boundary revival title formatter
- 6c4740d fix: preserve global receiver when invoking Window.fetch


<!-- release-note:site-latest@0575608 -->
### site-latest (0575608, 2026-12-31)
- 0575608 feat(ui): surface linked PR conflicts and quick Resolve/Resolving/Cancel button
- 98cf55f feat(ops): add private archive viewer, possible-duplicate UI, and sibling navigation
- 7ce5cda fix(auth): harden fetch receiver, OAuth state recovery, and background resume
- 3255a43 fix(ui): preserve feed scroll position across in-place re-renders
- 96d2b76 feat(ui): add mobile pull-to-refresh on feed scroll
- caa2b8c feat(markers): sync word-boundary revival title formatter
- 6c4740d fix: preserve global receiver when invoking Window.fetch


<!-- release-note:site-latest@98cf55f -->
### site-latest (98cf55f, 2026-12-31)
- 98cf55f feat(ops): add private archive viewer, possible-duplicate UI, and sibling navigation
- 7ce5cda fix(auth): harden fetch receiver, OAuth state recovery, and background resume
- 3255a43 fix(ui): preserve feed scroll position across in-place re-renders
- 96d2b76 feat(ui): add mobile pull-to-refresh on feed scroll
- caa2b8c feat(markers): sync word-boundary revival title formatter
- 6c4740d fix: preserve global receiver when invoking Window.fetch


<!-- release-note:site-latest@7ce5cda -->
### site-latest (7ce5cda, 2026-12-31)
- 7ce5cda fix(auth): harden fetch receiver, OAuth state recovery, and background resume
- 3255a43 fix(ui): preserve feed scroll position across in-place re-renders
- 96d2b76 feat(ui): add mobile pull-to-refresh on feed scroll
- caa2b8c feat(markers): sync word-boundary revival title formatter
- 6c4740d fix: preserve global receiver when invoking Window.fetch


<!-- release-note:site-latest@3255a43 -->
### site-latest (3255a43, 2026-12-31)
- 3255a43 fix(ui): preserve feed scroll position across in-place re-renders
- 96d2b76 feat(ui): add mobile pull-to-refresh on feed scroll
- caa2b8c feat(markers): sync word-boundary revival title formatter
- 6c4740d fix: preserve global receiver when invoking Window.fetch


<!-- release-note:site-latest@96d2b76 -->
### site-latest (96d2b76, 2026-12-31)
- 96d2b76 feat(ui): add mobile pull-to-refresh on feed scroll
- caa2b8c feat(markers): sync word-boundary revival title formatter
- 6c4740d fix: preserve global receiver when invoking Window.fetch


<!-- release-note:site-latest@caa2b8c -->
### site-latest (caa2b8c, 2026-12-31)
- caa2b8c feat(markers): sync word-boundary revival title formatter
- 6c4740d fix: preserve global receiver when invoking Window.fetch


<!-- release-note:site-latest@6c4740d -->
### site-latest (6c4740d, 2026-12-31)
- 6c4740d fix: preserve global receiver when invoking Window.fetch


<!-- release-note:v2026.12.31-773014d -->
### v2026.12.31-773014d (2026-12-31)
- 773014d feat(pr-conflicts): sync resolve-conflicts labels, markers, and 1-tap PR action


<!-- release-note:site-latest@773014d -->
### site-latest (773014d, 2026-12-31)
- 773014d feat(pr-conflicts): sync resolve-conflicts labels, markers, and 1-tap PR action


<!-- release-note:site-latest@9ed1326 -->
### site-latest (9ed1326, 2026-12-30)
- 9ed1326 ci: pass OAuth repository variables and project_title to release build
- 6c10e30 ci: add site release workflow
- 21de86c feat: scaffold Feedback Ops mobile GitHub OAuth dashboard

</details>
