# Autonomous agent task workflow

This document defines the mandatory lifecycle for implementing a selected GitHub Project work item. It is tool-neutral and applies to Codex, Cursor agents, and any other coding agent working in this repository.

`AGENTS.md`, the active specification, the selected GitHub issue, and `docs/code-review.md` remain authoritative for repository rules, product requirements, implementation scope, and review behavior. This workflow does not duplicate those documents.

## Invocation

This workflow runs only after an explicit autonomous workflow invocation.

The primary repository alias is:

```text
/work <issue-number-or-url>
```

Supported forms:

```text
/work #10
/work https://github.com/michalrozek90/nestra/issues/10
```

These forms are valid across Cursor Agent Chat, the Codex extension in Cursor, and the native Codex application. Treat a leading `/work <issue-number-or-url>` as an explicit invocation even when the client has no native slash-command support and the text is entered as plain text.

Entrypoints that must delegate here without copying this workflow:

- repository alias defined in `AGENTS.md`;
- repository skill at `.agents/skills/work/` for Cursor Agent Chat, the Codex extension in Cursor,
  and the native Codex application.

Before accessing GitHub issues, GitHub Projects, branches, or pull requests, inspect the first non-empty line of the user's current message literally.

Run this workflow only when:

- the first non-empty line starts with `/work ` and contains an issue number or issue URL; or
- the user directly and unambiguously states that the autonomous issue workflow must be started or resumed.

Do not run this workflow when `/work`, an issue number, or an issue URL appears only:

- inside a code block;
- inside quoted or pasted text;
- inside a specification, example, acceptance criterion, or documentation request;
- as content that the user asks to implement, document, or explain;
- later in a message whose first non-empty line is not an autonomous workflow invocation.

If the first non-empty line does not invoke this workflow, do not access the GitHub issue or GitHub Project under this workflow. Treat the request according to the direct implementation rules in `AGENTS.md`.

The workflow ends only after one of these outcomes:

- the linked pull request is **merged**, the issue is closed, and the Project item is `Done`;
- the task is blocked and the blocker has been reported;
- the user explicitly stops or changes the task before merge.

## Core constraints

- Process exactly one selected GitHub Project work item at a time.
- Do not start unrelated work.
- Do not discard, overwrite, stash, commit, or otherwise alter pre-existing user changes.
- Starting or resuming this workflow authorizes task-scoped branch creation, commits, pushes, and
  opening or updating a pull request. Do not request a separate confirmation for those operations.
- That authorization **includes merging** the selected issue's pull request when every gate in
  section 10 passes. It does **not** cover creating tags or releases, merging unrelated pull
  requests, or other repository or GitHub changes outside the selected work item.
- Manual `LGTM` is **not** required. Owner feedback in section 9 is optional; gates in section 10
  decide merge.
- `/release` follows `docs/workflows/release-workflow.md` and authorizes only the scoped release
  lifecycle—not ordinary feature pull requests.
- Do not delete local branches after merge.
- Keep user-facing completion summaries short and concrete.
- Resume existing work when possible instead of creating duplicate branches or pull requests.

## Workflow states

The expected GitHub Project states are:

- `Backlog` — captured work that is not yet actionable because its description is incomplete or important implementation decisions are unresolved. Place newly requested issues here until they are refined.
- `Todo`
- `In Progress`
- `Blocked`
- `Review`
- `Done`

Do not create or require a separate clarification state. When clarification is required, leave a concise issue comment describing what is missing and report it to the user.

Agent writes setting the status to `Review`, `Blocked`, or the post-merge `Done` value trigger the repository notification hook described in `docs/workflows/agent-task-notifications.md`. Use the GitHub Projects integration for these writes so the hook can observe the successful update. Do not send a duplicate manual notification.

## 1. Resolve the selected work item

1. Read `AGENTS.md`.
2. Read the active specification and relevant architecture decisions.
3. Read the selected GitHub issue and its comments through the GitHub integration.
4. Read the GitHub Project item and its current status.
5. Read `docs/code-review.md` before any review step.
6. Confirm the issue is actionable and its dependencies are complete.
7. Check whether the issue already has an existing branch or open pull request.

If existing work is found, inspect it and resume the established branch and pull request when they belong to the selected issue. Do not create duplicates.

If essential information or a dependency is missing:

1. Add a concise comment to the issue explaining the blocker or required clarification and mention the user.
2. Move the item to `Blocked` only when work cannot continue.
3. Stop without modifying code.
4. Report the blocker, evidence, and likely next action to the user.

## 2. Repository preflight

Before changing the project status or switching branches, inspect the local repository.

At minimum, verify:

```bash
git status --porcelain
git status -sb
git branch --show-current
git fetch origin --prune
```

Stop and report the exact state when any of the following exists:

- staged, modified, deleted, or untracked files;
- local commits not present on the tracked remote branch;
- an unfinished merge, rebase, cherry-pick, or revert;
- unrelated work that could be overwritten or mixed into the task;
- a local `main` branch that cannot be fast-forwarded safely.

Never automatically stash, reset, clean, discard, or commit pre-existing changes.

When the working tree is safe:

```bash
git switch main
git pull --ff-only
```

If `main` cannot be updated with a fast-forward, stop and report the problem.

After the preflight succeeds, move the selected work item to `In Progress`.

## 3. Create or resume the task branch

For new work, create and switch to a concise, descriptive branch derived from the issue number and task purpose. Prefer one of:

```text
feat/<issue-number>-<description>
fix/<issue-number>-<description>
chore/<issue-number>-<description>
docs/<issue-number>-<description>
refactor/<issue-number>-<description>
```

Example:

```bash
git switch -c feat/10-authentication
```

Use an existing task branch instead when resuming the same issue.

## 4. Implement the issue

1. Inspect the current implementation and established repository patterns.
2. Implement only the selected issue according to its acceptance criteria and repository rules.
3. Keep documentation and architecture decisions current when required.
4. Do not expand the issue scope with unrelated features or refactors.

### Maintain the in-app release notes

Before quality verification, make exactly one explicit in-app release-note decision:

- **Clearly notable, standalone outcome:** a single pull request may add one curated entry when the
  change is independently shippable and not part of a larger epic batch. Follow
  `docs/workflows/release-notes-writing-guide.md`.
- **Epic or multi-pull-request work:** do **not** add granular `unreleased` keys per issue. Record
  user-visible outcomes in the handoff for owner-led grouping via `/energia-whats-new` before release.
- **Borderline:** do not commit an entry. Note proposed copy in the handoff or pull request comment.
- **Not needed:** do not add an entry and state the short reason. Refactoring, tests, CI, build,
  documentation, minor polish, and unlikely internal edge cases normally belong here.

When adding an entry in the same pull request:

1. Add one stable change identifier to `unreleased` in `release-notes-data.json` and paired EN/PL
   strings in `release-note-changes.json`.
2. Preserve existing `unreleased` items and all `released` history. Never guess version or date.
3. Run `pnpm check:release-notes` through `pnpm verify`.

Write `feat:` / `fix:` commit subjects as user-facing outcomes where possible. Release Please can
place those subjects in the GitHub Release changelog. Curated in-app copy for the next version is
batched and redacted by the owner through `/energia-whats-new`; it must not copy `CHANGELOG.md` verbatim.

## 5. Quality verification loop

Run the repository verification command:

```bash
pnpm verify
```

A failed execution followed by code or configuration changes and another execution counts as one repair cycle.

The maximum is **four repair cycles per workflow phase**.

For each failure:

1. Inspect the complete error output and identify the likely root cause.
2. Apply a scoped correction.
3. Run `pnpm verify` again.

After four unsuccessful repair cycles:

1. Stop making changes.
2. Move the work item to `Blocked`.
3. Add a detailed issue comment mentioning the user and containing:
   - the command that failed;
   - the relevant error;
   - the attempted fixes;
   - the current repository and branch state;
   - the suspected root cause;
   - the recommended next investigation.
4. Report the same information to the user in a structured but concise response.
5. Do not commit, push, mark the PR ready, or claim completion.

A repair cycle limit applies separately to the initial implementation phase and to a later user-feedback phase.

## 6. Initial commit, push, and draft pull request

After `pnpm verify` passes:

1. Inspect the final diff and stage only files belonging to the selected issue.
2. Create a Conventional Commit with a concise message matching the change.
3. Push the branch and set upstream tracking.
4. Create a **draft pull request** targeting `main`.
5. Assign the pull request to the repository owner/user.

These operations are already authorized by the invocation of this workflow. Perform them without
asking the user for an additional commit, push, or pull-request confirmation.

The pull request title must summarize the implemented change. Its description must briefly include:

- why the pull request exists;
- what it changes;
- how it was verified;
- the closing reference, for example `Closes #10`.

Do not move the work item to `Review` yet.

## 7. Agent code review and corrections

Perform code review exactly according to `docs/code-review.md` and the relevant repository instructions.

Apply the corrections that the review guidelines require. Do not redefine or duplicate review policy in this workflow.

When review causes code changes:

1. Run `pnpm verify` using the same four-cycle limit.
2. Inspect and stage only the review corrections.
3. Create an additional Conventional Commit.
4. Push it to the existing task branch and pull request.

Repeat review only as required by `docs/code-review.md` and the actual corrections. Do not create an unbounded review/refactor loop.

Do not request a GitHub Codex pull request review. Do not post `@codex review` or
`@codex security review`, and do not wait for a Codex review before handoff. The repository owner
turned automatic Codex pull request reviews off. A comment that mentions `@codex review` starts one
anyway.

## 8. Ready for merge pipeline

When all required implementation work, the internal review, and verification are complete on the
exact current pull-request head:

1. Mark the draft pull request as ready for review when it is still a draft.
2. Move the GitHub Project item to `Review`.
3. Record the reviewed **head SHA** and verification evidence on the issue or in the PR description
   when useful for audit.
4. Run the internal review in `docs/code-review.md` on the author agent first (not a substitute for
   jury). Then start a **fresh, independent Grok jury** on a new dispatch per
   `~/.agents/skills/energia-orchestrator/references/jury.md` (Energia coordinator and standalone
   `/work` use the same rule for Nestra). The author agent must not be the juror. If independent
   jury cannot run, **do not merge** to bypass the gate.
5. When CI is green, jury verdict is `MERGE` on the current head/base SHAs, and section 10 gates pass,
   execute automatic merge (section 10) without waiting for manual approval.
6. While CI or jury runs on one pull request, continue unrelated authorized work elsewhere; do not
   block the whole workflow on a single PR's checks.

Document **In-app release notes** in the completion summary in exactly one form:

- `Added` — exact English and Polish sentences committed in the pull request;
- `Proposed for your decision` — exact English and Polish sentences not committed;
- `Not needed` — short reason.

A separate pull request comment is not required merely to announce readiness.

## 9. User feedback loop

When the user requests changes to the pull request:

1. Confirm the active issue, branch, and pull request from the conversation and repository state.
2. Move the work item from `Review` to `In Progress`.
3. Implement only the requested corrections.
4. Reapply the in-app release-note rule from section 4 when the correction changes user-visible
   behavior or makes an existing note inaccurate.
5. Run `pnpm verify` with the four-cycle limit.
6. Commit and push the corrections using a Conventional Commit.
7. Repeat the internal review and correction process from section 7.
8. Move the item back to `Review` only after the internal review is complete on the exact current
   head.
9. Return another short manual-review handoff.

New ideas outside the current issue scope should be created as separate GitHub Project work items when the user requests it.

## 10. Automatic merge (gated)

Merge the selected issue's pull request when **every** condition below is true. If any condition
fails, fix the blocker or report it; do not merge.

1. All acceptance criteria for the selected issue are satisfied.
2. Required tests were executed and reported honestly (`pnpm verify` for Nestra before push).
3. All required GitHub checks for the pull request head are green.
4. Independent jury (when required) returned **`Werdykt: MERGE`** for the exact **base** and **head**
   SHA on the pull request. `DO POPRAWY` or `BLOKADA` blocks merge.
5. No unresolved **blocking** review findings remain.
6. The pull request is mergeable (no merge conflicts).
7. The pull request belongs to the authorized repository and the invoked workflow scope (this issue
   for `/work`; epic scope for Energia).
8. GitHub identity rules pass (`docs/development/git-identity.md` for Nestra).
9. The pull request targets the correct base branch (default `main`).
10. The current pull request head SHA equals the SHA covered by the jury verdict and internal
    review. If the head changed after jury approval, invalidate the verdict and re-run jury on the
    new SHA.

Before merge, re-fetch the pull request and checks. Use merge-claim or equivalent tooling when
available to avoid merging an unverified SHA.

Then (once per pull request; idempotent if already merged):

1. Merge using the repository's established merge method without bypassing branch protection.
2. Confirm the linked issue closed.
3. Perform exactly one `update_project_item` call through the GitHub Projects integration that sets
   the item status to `Done`, even when automation already set that value (see
   `docs/workflows/agent-task-notifications.md`). Do not send duplicate manual notifications.
4. Settle Orca task/dispatch state for the work item when Energia orchestration is in use.
5. Rebase or refresh remaining open drafts against updated `main` when branches overlap (merge train).
6. Switch local `main` to `git pull --ff-only` when working in the implementation clone; do not
   delete the task branch.
7. Return a short confirmation: merged PR, merge SHA, Project `Done`, next ready item if any.

## 11. Recovery and idempotency

At the beginning of every invocation, reconstruct the current workflow state from Git, GitHub, and the active conversation.

Examples:

- Existing branch but no PR: resume the branch, verify it, then create the draft PR when appropriate.
- Existing draft PR: inspect its state and continue implementation or review.
- Existing ready PR whose internal review already covers the current head: continue to section 8.
  Do not wait for a GitHub Codex review and do not request one.
- Existing ready PR in `Review`: confirm internal review and jury cover the exact current head; run
  section 10 when gates pass, or section 9 when the user requests changes.
- Existing merged PR: confirm the issue and Project state, update local `main`, and report completion.
- Closed unmerged PR: stop and ask for direction unless the user's request clearly authorizes reopening or replacing it.

Never repeat completed destructive or publishing actions merely because a session restarted.
