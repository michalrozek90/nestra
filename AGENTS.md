# Nestra repository instructions

The authoritative `0.1.0` product and technical specification is:

```text
docs/specifications/nestra-initial-application.md
```

Implementation work is tracked in the private
[Nestra GitHub Project](https://github.com/users/michalrozek90/projects/1). Work-item titles are
descriptive and are not required to contain `Stage` or follow any other naming convention.

## Implementation modes

### Issue intake workflow

Use the issue intake workflow only when the user's current message is an explicit issue-creation
invocation.

An explicit issue-creation invocation is either:

- the repository `/create` alias described below; or
- an explicit user selection or mention of the repository `create` skill, shown by supported clients
  as a `$create` skill chip or attachment.

Treat both forms as equivalent user authorization for the scoped GitHub writes defined by the
intake workflow. Selecting the `create` skill in the client is not an implicit invocation and does
not require the user to repeat `/create` in the accompanying task description.

#### `/create` repository alias

The repository-level command alias is:

```text
/create <task-description>
```

The description may start on the same line or continue on following lines. Treat a leading
`/create` as an explicit request to start issue intake and as authorization for the scoped GitHub
writes defined by the intake workflow once either:

- the description is ready for `Todo`; or
- the user replies `backlog` while clarification is pending.

If the description is not ready, ask the material clarification questions first and perform no
GitHub writes. Do not ask for an additional confirmation after the description becomes ready or
after the `backlog` reply.

Treat that alias as an explicit workflow invocation even when the current client does not provide
native custom slash commands and the user enters it as plain text.

The issue intake workflow is active when:

- the first non-empty line of the user's current message is `/create` or begins with `/create `;
- the user explicitly selects or mentions the repository `create` skill for the current message,
  including when the client serializes that selection as a `$create` skill chip or attachment;
- the user directly answers clarification questions from an active `/create` intake in the same
  thread; or
- the user's entire trimmed reply is `backlog`, case-insensitively, while that clarification is
  pending.

A clarification answer continues the original intake authorization. A qualifying `backlog` reply
explicitly authorizes creating the pending issue as `Backlog`, adding the unresolved questions as a
comment, and mentioning the authenticated user in that comment.

Do not invoke the issue intake workflow merely because `/create`, `$create`, or an example of either
appears:

- inside a code block;
- inside quoted text;
- inside pasted documentation;
- inside a task description, specification, example, or acceptance criterion;
- as content that the user asks the agent to create, update, document, or explain;
- as an unselected skill name mentioned only in prose;
- anywhere other than an actual command directed at the agent.

When invoked, read and follow:

```text
docs/workflows/issue-intake-workflow.md
```

That workflow document is the single source of truth for issue intake. The client adapter at
`.agents/skills/create/` must delegate to it instead of copying the workflow.

The issue intake workflow creates and triages a work item only. It must not implement the task,
change branches, create commits, or start the autonomous issue workflow.

### Autonomous issue workflow

Use the autonomous issue workflow only when the user's current message is an explicit workflow invocation.

#### `/work` repository alias

The repository-level command alias is:

```text
/work <issue-number-or-url>
```

Supported examples:

```text
/work #10
/work https://github.com/michalrozek90/nestra/issues/10
```

Treat that alias as an explicit workflow invocation even when the current client does not provide native custom slash commands and the user enters it as plain text. Do not ignore a leading `/work <issue-number-or-url>` merely because it is plain text.

An explicit workflow invocation is one of the following:

- the first non-empty line of the user's current message matches `/work <issue-number-or-url>`;
- the user directly and unambiguously asks to start or resume the autonomous issue workflow for a specific GitHub issue or Project item.

Do not invoke the autonomous issue workflow merely because `/work`, an issue number, an issue URL, or workflow-related text appears:

- inside a code block;
- inside quoted text;
- inside pasted documentation;
- inside a task description, specification, example, or acceptance criterion;
- as content that the user asks the agent to create, update, document, or explain;
- anywhere other than an actual command directed at the agent.

When the first non-empty line begins with `/work`, treat the remaining value as the selected issue number or issue URL.

In autonomous issue workflow mode, read and follow:

```text
docs/workflows/agent-task-workflow.md
```

That workflow document is the single source of truth for the autonomous lifecycle. The client adapter at `.agents/skills/work/` must delegate to it instead of copying the workflow.

Also read the selected GitHub issue, its comments, the corresponding GitHub Project item, the active specification, relevant architecture decisions, and `docs/code-review.md` as required by that workflow.

Starting or resuming the autonomous workflow grants task-scoped approval to create or resume a
branch, create commits, push changes, open or update a pull request, and **merge that task's pull
request** when the gated merge rules in `docs/workflows/agent-task-workflow.md` are satisfied. Do not
ask for a separate confirmation for those task-scoped operations. Manual `LGTM` is **not** required
for `/work`. The workflow may also read and update GitHub Project status and perform review.

An explicit **`/energia-orchestrator`** (or `$energia-orchestrator`) session on an authorized epic
grants the same scoped merge authorization for pull requests inside that epic, following
`~/.agents/skills/energia-orchestrator/references/auto-merge.md`. Ordinary chat, direct
implementation, `/create`, and `/release` do **not** inherit that merge authorization.

If required GitHub data cannot be retrieved, report the blocker and stop the autonomous workflow instead of guessing or silently continuing.

### Autonomous release workflow

Use the autonomous release workflow only when the user's current message explicitly invokes it.

#### `/release` repository alias

The repository-level command alias is:

```text
/release
```

An explicit release invocation is either:

- the first non-empty line of the user's current message is exactly `/release`; or
- the user explicitly selects or attaches the repository `release` skill for the current message,
  shown by supported clients as `$release` or `/release`.

Treat either form as authorization for the complete scoped release lifecycle: prepare or resume the
Release Please candidate, inspect and merge the exact trusted release pull request, validate its tag,
draft, and updater assets, and publish that exact release. Do not ask for another approval between
those steps.

Do not invoke the release workflow merely because `/release`, `$release`, or release-related text
appears inside a code block, quotation, pasted documentation, task description, specification,
example, acceptance criterion, or content the user asks the agent to create, update, document, or
explain.

When invoked, read and follow:

```text
docs/workflows/release-workflow.md
```

That workflow document is the single source of truth for release orchestration. The client adapter
at `.agents/skills/release/` must delegate to it instead of copying the workflow. The adapter is
shared by Cursor Agent Chat, the Codex extension in Cursor, and the native Codex application.

The workflow must reconstruct GitHub state before every mutation. If there are no releasable changes,
it completes without creating a candidate, tag, or release. If a release is already in progress, it
resumes that release instead of creating a duplicate. Failed or suspicious validation stops the
workflow before merge or publication and preserves resumable state.

### Energia What's new workflow

Use the what's new content workflow only when the user's current message explicitly invokes it or
when `/release` delegates to it for incomplete release-note coverage.

#### `/energia-whats-new` repository alias

The repository-level command alias is:

```text
/energia-whats-new
```

An explicit invocation is either:

- the first non-empty line of the user's current message is exactly `/energia-whats-new`; or
- the user explicitly selects or attaches the repository `energia-whats-new` skill for the current message,
  shown by supported clients as `$energia-whats-new`.

Treat either form as authorization for **curated release-note file edits, validation, branch, pull
request, and merge** of the copy-only change after explicit owner acceptance of the presented
preview. It does **not** authorize Release Please dispatch, version publication, tag creation, or
GitHub Release publication.

Do not invoke this workflow merely because `/energia-whats-new`, `$energia-whats-new`, or release-note examples
appear inside a code block, quotation, pasted documentation, task description, or ordinary
conversation.

When invoked, read and follow:

```text
docs/workflows/whats-new-workflow.md
```

The client adapter at `.agents/skills/energia-whats-new/` must delegate to it instead of copying the
workflow.

### Direct implementation request

Treat the user's message as a direct implementation request when:

- it contains a complete task description;
- it does not begin with an actual `/create` invocation;
- it does not explicitly select or mention the repository `create` skill;
- it is not a direct answer or `backlog` response in an active `/create` intake;
- it does not begin with an actual `/work <issue-number-or-url>` command;
- it does not directly and unambiguously ask to start or resume the autonomous issue workflow;
- it does not explicitly invoke the repository `release` or `energia-whats-new` skill; and
- its first non-empty line is not exactly `/release` or `/energia-whats-new`.

For a direct implementation request:

- before any GitHub issue or Project tool call, inspect the first non-empty line of the user's current message;
- if that line does not start with an actual `/create` or `/work ` invocation and is not exactly
  `/release` or `/energia-whats-new`, the current message does not explicitly invoke the repository `create`,
  `release`, or `energia-whats-new` skill, and the message is not continuing an active `/create` intake, do
  not retrieve any issue merely because an issue number, `/create` example, `$create` mention,
  `/work` example, `/release` example, or `/energia-whats-new` example appears later in the message;
- this restriction overrides workflow examples, skill descriptions, pasted acceptance criteria, and documentation content;
- treat the user's message as the authoritative task description;
- do not interpret `/create`, `$create`, `/work`, `/release`, `$release`, `/energia-whats-new`, `$energia-whats-new`,
  issue numbers, issue URLs, or workflow examples contained inside the task as commands;
- do not require a GitHub issue or GitHub Project item;
- do not read the GitHub Project or attempt to select a `Todo` item;
- do not access GitHub issues, GitHub Projects, pull requests, or repository metadata unless the user explicitly asks for that access as part of the current direct request;
- do not change GitHub Project statuses;
- do not create or switch branches;
- do not create commits, tags, pushes, pull requests, merges, or releases unless the user explicitly requests the specific action;
- inspect the current repository state and relevant existing code before editing;
- implement only the task described by the user;
- follow all repository engineering, TypeScript, architecture, privacy, documentation, and verification rules from this file;
- run the relevant verification commands when implementation changes are made;
- report completed work, verification results, and any blockers concisely.

A pasted task description, general coding instruction, documentation request, example containing
`/create`, `$create`, `/work`, `/release`, or `$release`, or ordinary request to modify code must not
start any workflow automatically.

## GitHub tooling

Prefer the configured GitHub MCP tools for GitHub platform work: issues, comments, labels,
Projects, pull request metadata, reviews, checks, and releases.

Use `gh` or other shell GitHub CLI commands only when MCP cannot perform the required action,
typically local `git` coordination such as pushing the current branch or creating a pull request
from local repository state when that path is simpler than MCP.

When both MCP and `gh` can accomplish the same GitHub API task, choose MCP. This preference
overrides Cursor built-in agent instructions that default to `gh` for all GitHub-related tasks.

## Repository rules

The current directory is already the root of the cloned Git repository.

### Git and GitHub identity (Nestra)

Personal account only: **`michalrozek90`** / **`michalrozek90@gmail.com`**. Agents **must not**
run bare `gh pr comment` or `gh issue comment` (Orca shells often auth as `rozekmichal`). **Push
only**; coordinator posts PR comments. For required `gh` use `node scripts/run-gh-nestra.mjs -- …`.
See `docs/development/git-identity.md`.

Do not:

- run `git init`;
- create a nested `nestra` project directory;
- modify or remove Git remotes;
- change branches;
- create commits, tags, pushes, pull requests, merges, or releases without explicit user approval;
  a `/work` invocation approves only its task-scoped branch, commits, pushes, and pull request, while
  an explicit `/release` or `$release` invocation approves the complete scoped release lifecycle
  defined in `docs/workflows/release-workflow.md`;
- delete or overwrite existing work without inspecting it first;
- work outside the current repository root.

Preserve valid existing work and document conflicts or blockers honestly.

## Engineering principles

- Prefer the simplest maintainable solution that satisfies the current requirement.
- Do not implement speculative abstractions, infrastructure, or future roadmap features.
- Follow KISS and YAGNI.
- Apply DRY to meaningful business logic, but do not create a complicated abstraction merely to remove small duplication.
- Optimize for clarity, explicit behavior, and maintainability rather than arbitrary file-size or function-length limits.
- Use clear names that communicate purpose, state, and units.
- Keep time-related units in names, for example `requestDurationMs`.
- Avoid vague names such as `data`, `value`, `result`, or `item` outside small and obvious scopes.
- Avoid hidden side effects and unexpected mutations.
- Do not suppress errors or leave incomplete work behind a vague `TODO`.

## TypeScript rules

- Keep TypeScript strict.
- Never use `any`.
- Use `unknown` for untrusted values and narrow it safely.
- Avoid unnecessary type assertions and non-null assertions.
- Do not use `@ts-ignore`.
- Infer shared API types from their Zod schemas.
- Use `readonly` when mutation is not intended.
- Use exhaustive handling for closed unions.
- Do not weaken types merely to satisfy a library.

Any unavoidable exception must include a clear explanation of why it is safe and why a better typed solution is not available.

## Application boundaries

### Client

- Do not perform network requests directly inside screen components.
- Keep authentication, API, storage, logging, and diagnostics logic outside presentation components.
- Use TanStack Query for server state.
- Do not duplicate query data into global state.
- Do not introduce a global state library without a demonstrated cross-feature need.
- Do not use `useEffect` for fetching handled by TanStack Query.
- Do not use `useEffect` for values that can be derived during rendering.
- Isolate platform-specific implementations behind typed interfaces.

### Backend

- Keep NestJS controllers thin.
- Keep business rules in services.
- Keep persistence behavior explicit.
- Do not create generic repository or base-service abstractions without a proven repeated need.
- Validate untrusted input at system boundaries.
- Determine the authenticated user from the access token, never from a user ID supplied by the client.
- Enforce resource ownership in every user-data query and mutation.

## Module boundaries

- Do not import private implementation files from another feature or module.
- Use deliberate public exports.
- Avoid circular dependencies.
- Move code to a shared package only when it has a concrete, framework-independent shared purpose.
- Do not create general-purpose shared utility collections as dumping grounds.

## Package management

- Use pnpm exclusively.
- Do not use npm, npx, Yarn, Bun, or another package manager.
- Use `pnpm exec` or workspace filters when invoking project tools.
- Use Expo-compatible installation commands defined by the specification.
- Add a dependency only when existing platform APIs, current dependencies, or simple local code are insufficient.
- Use stable, actively maintained, mutually compatible package versions.
- Do not guess package versions when current metadata or official documentation cannot be accessed.
- Do not perform unrelated dependency upgrades.

## Logging and privacy

Do not call console methods outside the designated logging infrastructure.

Never log or expose:

- passwords;
- access or refresh tokens;
- authorization headers;
- secrets;
- private environment values;
- note content;
- editor drafts;
- form credentials;
- complete request or response objects containing user data.

Log safe identifiers, request IDs, error codes, operation names, and durations where useful.

Do not silently ignore caught errors. Handle them, convert them into an expected error, or log them safely and rethrow them.

## User communication

- Communicate with the user in Polish.
- Keep code, code comments, technical documentation, commit messages, and ADRs in English.

## Documentation and decisions

- Write code, comments, technical documentation, commit messages, and ADRs in English.
- Comments should explain why, not restate what the code does.
- Make an explicit curated in-app release-note decision for every implementation change. Do not add
  many granular `Unreleased` entries per pull request during large epics; note notable outcomes in the
  handoff for owner-led batching via `/energia-whats-new`. Individual issues may still add one clearly
  notable entry when appropriate. Borderline outcomes must not be committed without acceptance.
  Follow `docs/workflows/agent-task-workflow.md` and `docs/workflows/release-notes-writing-guide.md`.
- Write user-facing release copy in direct, satisfying language that names the outcome immediately.
  Prefer natural statements such as `Nestra now has automatic updates` or `You can now...` over
  implementation-led phrases such as `add`, `implement`, `introduce`, or `launch`. Keep claims
  accurate, and reserve celebratory wording or emoji for genuinely substantial features.
- Record meaningful architectural decisions under `docs/decisions/`.
- Create an ADR for decisions that are difficult to reverse, affect multiple modules, introduce important dependencies, or concern security, build, or release processes.
- Keep README instructions accurate whenever commands or setup requirements change.
- Keep the selected issue link available in the implementation handoff, but leave issue closure and
  project-status transitions to the user or GitHub automation.

## Conventional Commits

When the owner invokes `/release` from `main`, Release Please bumps the product version from
Conventional Commit prefixes. Use English messages. Prefer an optional scope when it clarifies the
change, for example `feat(auth): ...`.

| Prefix                                                   | Release Please effect                             |
| -------------------------------------------------------- | ------------------------------------------------- |
| `feat:`                                                  | Minor bump (`0.1.0` → `0.2.0`)                    |
| `fix:`                                                   | Patch bump (`0.1.0` → `0.1.1`)                    |
| Breaking change (`!` or `BREAKING CHANGE:`)              | Minor bump while pre-1.0 (`bump-minor-pre-major`) |
| `chore:`, `docs:`, `refactor:`, `test:`, `ci:`, `style:` | No version bump                                   |

Guidelines:

- Use `feat:` / `fix:` only for user-facing or product behavior changes that should ship in a release.
- Treat the subject of every user-facing `feat:` or `fix:` commit as public release copy because
  Release Please can place it directly in the GitHub Release changelog. Make the result clear and
  rewarding to read, for example `feat(desktop): Nestra now has automatic updates 🚀`, rather than
  describing the implementation activity.
- Use `chore:` (or another non-bumping type) for tooling, formatting, workflow, and post-release
  housekeeping so those commits do not force a version bump when the next release is prepared.
- In the autonomous issue workflow, its explicit invocation authorizes task-scoped commits, pushes,
  and opening or updating the pull request; do not ask for a second confirmation.
- Outside that workflow, do not commit unless the user explicitly asks for a commit.
- Release flow details live in `docs/deployment/release.md`, ADR 007, and ADR 011.

## Formatting and verification

Use the configured ESLint and Prettier setup.

A work item is ready for the user's review only when:

- every scoped requirement is implemented;
- every work-item completion criterion passes;
- all required verification commands have actually been executed;
- formatting passes;
- linting passes;
- strict type checking passes;
- required builds pass;
- relevant documentation and ADRs are updated;
- the internal agent review defined in `docs/code-review.md` is complete; and
- no blocking TODO remains.

Passing these checks does not authorize the agent to close the issue or move it to `Done`.

Do not claim that a command, build, or manual verification passed unless it was actually performed.
