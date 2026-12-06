---
name: energia-orchestrator
description: >-
  Use when the user invokes /energia-orchestrator or $energia-orchestrator.
  Cross-project Orca coordinator (lanes A/B/C, Grok jury). Not Orca /orchestration.
user-invocable: true
argument-hint: '[goal, epic, or issues]'
disable-model-invocation: true
---

# Energia orchestrator

Thin repo entrypoint. Do not duplicate policy here.

Read and follow the personal skill and all of its references:

```text
~/.agents/skills/energia-orchestrator/
```

Load **`orca-cli`** and native **`orchestration`** (`ORCA skills get orchestration`) for CLI syntax.

Nestra epic closure does not auto-run `/energia-whats-new`. Batch curated in-app copy via
`docs/workflows/whats-new-workflow.md` before release.
