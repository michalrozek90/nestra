---
name: energia-whats-new
description: >-
  Use when the user invokes /energia-whats-new, /energ, or $energia-whats-new in Nestra. Prepare
  curated Co nowego / What's new copy. Also when /release delegates here for missing coverage.
user-invocable: true
disable-model-invocation: true
---

# Energia What's new

## Overview

Thin entrypoint for owner-led curated release-note preparation. Do not duplicate workflow here.

## Instructions

1. Read `AGENTS.md`.
2. Read `docs/workflows/whats-new-workflow.md` as the single source of truth.
3. Read `docs/workflows/release-notes-writing-guide.md` before drafting copy.
4. Confirm explicit `/energia-whats-new` or `$energia-whats-new` selection, or valid `/release`
   delegation.
5. Analyze `origin/main` since the latest published release; group outcomes; build PL and EN previews.
6. Do **not** write release-note files, commit, or open a pull request until the owner explicitly
   accepts the preview.
7. After acceptance, follow the persistence and merge steps in the workflow document.
8. Update `release-notes-coverage.json` when mappings change.
