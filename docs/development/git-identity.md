# Git and GitHub identity (Nestra)

Nestra is a **personal** repository under `michalrozek90/nestra`.

## Required identity

| Tool                   | Value                     |
| ---------------------- | ------------------------- |
| Git `user.email`       | `michalrozek90@gmail.com` |
| GitHub CLI active user | `michalrozek90`           |

Do **not** use the company GitHub account (`rozekmichal`) or `michal.rozek@blockydevs.com` for commits, pushes, or `gh` comments in this repo.

## One-time machine setup (recommended)

Do this once per computer (or after Windows profile changes). Then rely on it unless agents open shells with wrong env.

1. **Windows user environment:** no `GH_TOKEN` or `GITHUB_TOKEN`. Company PAT only as **`GH_TOKEN_WORK`** (see Cursor MCP `github-work`).
2. **`gh auth login`** / `gh auth switch` so active user is **`michalrozek90`** (check with `gh auth status`).
3. **`~/.gitconfig`** includes `D:/PROGRAMOWANIE/Moje/` and Nestra Orca worktrees → `~/.gitconfig-personal` (Gmail author).
4. In this clone (recommended): `pnpm install:git-hooks` — `pre-push` runs `check:git-identity` then **`pnpm verify`** (CI Quality gate). Pushes fail when local checks would fail on GitHub.

**New Orca / agent terminal:** run `pnpm check:git-identity` once before the first push or `gh pr comment` (confirms `gh` user). No need to repeat on every push.

## GitHub server-side email rules

Rulesets that restrict **commit author / committer email** are **not available** on this personal repository (GitHub API returns invalid rule). Access is already limited: the only collaborator is **`michalrozek90`** — the company account cannot push here unless invited.

Server rules would not stop **`gh pr comment`** written under the wrong CLI login anyway; that still depends on shell credentials.

## Why the company account appeared

`gh` and Git credential helper honor **`GH_TOKEN`** / **`GITHUB_TOKEN`** before the keyring. A company PAT under that name makes pushes and comments as `rozekmichal` even when `git user.email` is Gmail.

## Optional scripts

| Command                         | When                                                                     |
| ------------------------------- | ------------------------------------------------------------------------ |
| `pnpm check:git-identity:quick` | Local only: email + no override tokens                                   |
| `pnpm check:git-identity`       | Adds one `gh api` call to confirm login                                  |
| `pnpm install:git-hooks`        | Point `core.hooksPath` at `.githooks` (identity + `pnpm verify` on push) |

CI skips identity checks (`GITHUB_ACTIONS=true`).

## Agents and Orca workers

**Do not use bare `gh` for comments.** `gh pr comment` / `gh issue comment` use `GH_TOKEN` from the
shell; agent terminals often post as **`rozekmichal`** while git commit email stays Gmail.

| Action            | Rule                                                                               |
| ----------------- | ---------------------------------------------------------------------------------- |
| `git push`        | With hooks: identity + `pnpm verify`. Without hooks: run `pnpm verify` before push |
| PR/issue comments | **Coordinator only**, or `node scripts/run-gh-nestra.mjs pr comment …`             |

`run-gh-nestra.mjs` uses `NESTRA_GITHUB_TOKEN` and verifies login is `michalrozek90`. Do not use
`github-work` MCP for Nestra writes.
