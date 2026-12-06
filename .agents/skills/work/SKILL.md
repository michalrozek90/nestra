---
name: work
description: Start or resume the autonomous GitHub issue workflow for a selected issue. Use when the user writes `/work <issue-number-or-url>`, or asks to start or resume work on a GitHub issue or Project item.
---

# Work

## Overview

Thin entrypoint for the repository autonomous issue workflow. Do not duplicate the workflow here.

## Instructions

1. Read `AGENTS.md`.
2. Read `docs/workflows/agent-task-workflow.md` and follow it as the single source of truth.
3. Treat the supplied issue number or issue URL as the selected work item.
4. Start or resume the existing workflow for that item. Prefer an existing branch and pull request over creating duplicates.
5. Stop and report blockers exactly as the workflow requires. Do not guess missing GitHub data or continue silently.
6. Before merge, obtain an independent Grok jury verdict per `~/.agents/skills/energia-orchestrator/references/jury.md`; author self-review does not count.
7. When section 10 gates pass, merge the task pull request without waiting for manual `LGTM`. Do not merge outside the selected issue scope.
