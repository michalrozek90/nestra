# What's new content workflow (`/energia-whats-new`)

Single source of truth for preparing curated in-app release notes. Tool-neutral; applies to Cursor,
Codex, and other agents in this repository.

Read `docs/workflows/release-notes-writing-guide.md` for editorial rules. Read
`docs/decisions/012-curated-release-note-lifecycle.md` for data lifecycle.

## Invocation and authorization

Run only when:

- the first non-empty line of the current message is exactly `/energia-whats-new`; or
- the user explicitly selects or attaches the repository `$energia-whats-new` skill; or
- `/release` delegates here because coverage audit is incomplete (see integration below).

`/energia-whats-new` authorizes **release-note file edits, validation, branch, pull request, and merge** of
that copy-only pull request after explicit owner acceptance of the preview. It does **not**
authorize Release Please dispatch, version publication, tag creation, or GitHub Release publication.

Do not run for quoted `/energia-whats-new`, examples in documentation, or casual mention.

## Inputs and reference points

1. `git fetch origin main`.
2. Latest **published** product version from newest entry in `release-notes-data.json` → `released[0]`
   and matching git tag `v<version>`.
3. Analyze `origin/main` at `refs/heads/main`, not unrelated local branches.
4. Commits on first-parent line `v<published>..origin/main`.
5. Existing `unreleased` identifiers and translations on `origin/main`.
6. `release-notes-coverage.json` mappings (see Coverage).

Ignore: open pull requests, local uncommitted work, purely internal changes, features removed before
merge, and user-invisible partial epic work.

## Analysis rules

- User-facing releasable commits: Conventional `feat:` and `fix:` on the release line unless
  covered by metadata or clearly internal (`chore`, `docs`, `ci`, `refactor`, `test` without UX).
- Inspect PR/issue linkage and diffs when commit subjects are misleading.
- Group by **product outcome** (epic/module/issue theme), not per commit.
- If `unreleased` already contains an identifier mapped to the epic in coverage metadata, treat
  further epic PRs as covered without new keys or copy changes unless the owner requests an update.
- Propose **consolidation** when many granular shopping (or similar) keys should become one module
  entry per the writing guide.

## Owner preview (mandatory before writes)

Present **two** full previews (Polish and English) mirroring app grouping:

```markdown
## Co nowego

### Nowości

- …

### Poprawki

- …
```

```markdown
## What's new

### New

- …

### Fixes

- …
```

Use final user-facing sentences only. Omit empty sections. Do not show JSON keys, PR numbers,
issues, commits, or audit jargon.

Ask briefly whether the owner accepts or wants edits. **Preview alone is not acceptance.**

## Iterative editing

Interpret natural-language feedback (accept, shorten, replace one item, merge entries, use exact
owner-supplied text). Keep accepted items stable; re-show the **complete** PL and EN preview after
each revision.

If owner text violates validation (semicolon, length, false claim), explain and ask for a revision
instead of silently changing meaning.

## Acceptance and persistence

After **explicit acceptance** only:

1. `git fetch origin main` again. If new user-visible commits landed since the last preview, stop and
   re-run preview.
2. Update `apps/client/src/features/releases/release-notes-data.json` (`unreleased` only).
3. Update `apps/client/src/i18n/en/release-note-changes.json` and `pl/release-note-changes.json`.
4. Update `apps/client/src/features/releases/release-notes-coverage.json` mappings.
5. Run `pnpm check:release-notes` and `pnpm check:release-notes-style` (warnings require conscious
   review).
6. Run `pnpm test:release-notes`.
7. Create a dedicated branch from current `origin/main`, commit, push, open pull request.
8. Complete repository code review per `docs/code-review.md`.
9. Merge when required checks pass (no extra owner LGTM when acceptance already covers copy).
10. If review requires material copy changes, return to preview and acceptance.

Never edit `released` history. Never overwrite owner local unrelated work.

## Coverage metadata

File: `apps/client/src/features/releases/release-notes-coverage.json`

Links `changeId` values to `pullRequests`, `issues`, and optional `epics` so audit knows a commit is
covered even when its merge commit did not touch note files. Update mappings when adding or
consolidating entries. `/energia-whats-new` must not re-propose changes already covered.

## Integration with `/release`

Before Release Please preparation, `/release` runs `pnpm audit:release-notes-coverage -- --gate`.
When `gateStatus` is `blocked`, `/release` reads **this document** and runs the preview → acceptance
→ persist workflow in the same session without requiring the owner to type `/energia-whats-new` manually.
When `gateStatus` is `clear` and `unreleased` is complete, continue `/release` without re-asking
about previously merged copy.

## Integration with implementation and Energia

Issue and epic implementers **must not** add many granular `unreleased` entries per pull request.
Note notable outcomes in handoff for later `/energia-whats-new`. Epic closure does not auto-run this
workflow; the owner may batch multiple epics before release.
