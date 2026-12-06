# Energia orchestrator lanes (Nestra)

Policy and CLI live in `~/.agents/skills/energia-orchestrator/`. Every orchestrator session
bootstraps **three** Orca home worktrees for this repo:

| Lane | Sidebar label         | Worktree path (this machine)                                    |
| ---- | --------------------- | --------------------------------------------------------------- |
| A    | `A · Codex (impl)`    | `C:/Users/micha/orca/workspaces/nestra/harness-codex-smoke`     |
| B    | `B · Grok (impl)`     | `C:/Users/micha/orca/workspaces/nestra/harness-grok-smoke`      |
| C    | `C · Grok (failover)` | `C:/Users/micha/orca/workspaces/nestra/harness-c-grok-failover` |

| C (retiring) | `C · legacy merge-train (drain)` | `.../lane-c-merge-train` — remove after in-flight handoffs finish |

Lane **C** must be a **sibling** home worktree like A/B (not nested under the IDE `main` checkout), or Orca hides it in the sidebar.

**Orca run `run_a60c32234567` (2026-12-06 resume prep):**

| Lane | Live dispatch      | Notes                                                                |
| ---- | ------------------ | -------------------------------------------------------------------- |
| A    | `ctx_7e2e4269eb1b` | Codex `in_progress` on `issue-157-swipe-purchase` — do not stop      |
| B    | `ctx_7f8fb4d8f5ea` | Grok home `harness-grok-smoke`                                       |
| C    | `ctx_b0e29dc1e0e1` | Standby on `harness-c-grok-failover`; stale retained C releases done |

Legacy `lane-c-merge-train` dispatches remain historical until drained; route C mail only to the live home dispatch above.

**Routing (Stage 3):** standard implementation defaults to **B**; **A** takes hard/risk work only;
while A is quota-blocked, **C** takes hard/carryover primary work and **B** keeps standard tasks until A
is verified live again, then C drains and stays on standby in the sidebar.

Reconcile scripts require **`-ExpectedRunId <bound>`**. Coordinator supervision uses
`orca orchestration check --peek --wait --timeout-ms 90000` between control cycles (see skill
`coordinator-supervision.md`).

Workers must pass `pnpm verify` (including `format:check`) before push; see skill `ci-verification.md`.

## Slash menu (Orca / Cursor)

Energia skills share the `energia-` prefix: `/energia-orchestrator`, `/energia-whats-new`. The `/`
menu may show only one **Project** skill plus one **Personal** skill while filtering; if
`issue-workflow` appears instead of `energia-whats-new`, type `/energia-whats` or attach
`$energia-whats-new`. Nestra also ships `.cursor/commands/energia-whats-new.md` as a legacy slash
entry.

## Slash menu (Orca / Cursor)

Energia skills share the `energia-` prefix: `/energia-orchestrator`, `/energia-whats-new`. The `/`
menu may show only one **Project** skill plus one **Personal** skill while filtering; if
`issue-workflow` appears instead of `energia-whats-new`, type `/energia-whats` or attach
`$energia-whats-new`. Nestra also ships `.cursor/commands/energia-whats-new.md` as a legacy slash
entry.
