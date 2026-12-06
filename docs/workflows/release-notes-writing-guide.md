# Curated in-app release notes — writing guide

Authoritative editorial standard for the **What's new** / **Co nowego** screen. Machine
configuration lives in `release-notes-data.json` and paired `release-note-changes.json` files. This
guide defines how humans and agents write copy.

## Audience and purpose

The screen is not a technical changelog, functional specification, or user manual. Each entry
communicates **one** product outcome (a new capability or a user-visible fix) and, when natural, its
main benefit.

## Format constraints (enforced)

| Rule                 | Limit                                        |
| -------------------- | -------------------------------------------- |
| Lines per entry      | exactly one                                  |
| Characters           | prefer 60–150, hard max 300                  |
| Semicolons           | forbidden                                    |
| Newlines inside copy | forbidden                                    |
| Languages            | paired PL and EN for every active identifier |

## Voice and style

- Natural, correct Polish and English.
- Plain language for non-technical users.
- Friendly, professional tone; concrete rather than vague.
- Prefer one short sentence; vary structure across entries.
- Do not pack many features into one sentence using commas as a feature list.
- No technical jargon (for example swipe, undo queue, API, CRUD, persistence, backend, refactor).
- No hollow marketing (for example “discover new possibilities”, “a new dimension of organization”,
  “an even better experience”, and similar phrases in either language).
- Match in-app product naming (Shopping, Settings, Notes, and established Polish UI labels).

## Grouping (product unit, not PR)

- One **epic-level module** (for example Shopping) → typically **one** `new` identifier such as
  `shoppingModule`.
- Do not add separate entries for every mechanic inside the same module.
- Separate entries only for **independent** notable outcomes (for example account deletion, What's
  new behaviour on first launch).
- Use `fixes` only for user-visible corrections worth calling out.

## Unacceptable vs preferred direction

Unacceptable (feature laundry list):

```text
PL: Dodano wielorazowe listy zakupów, szablony, gesty przesuwania, mechanizm cofania i konfigurację kategorii.
EN: Added reusable shopping lists, presets, swipe actions, undo functionality and category configuration.
```

Preferred direction (benefit-led, single thought):

```text
PL: Planuj zakupy w Nestrze i wracaj do swoich list, zamiast za każdym razem zaczynać od zera.
EN: Plan your shopping in Nestra and reuse your lists instead of starting from scratch.
```

Another acceptable pattern:

```text
PL: Możesz teraz usunąć swoje konto bezpośrednio w aplikacji.
EN: You can now delete your account directly in the app.
```

Examples illustrate direction only; they are not approved product copy until the owner accepts a
preview from `/energia-whats-new`.

## Agent process before proposing copy

1. Understand the shipped user outcome from code scope, not commit title alone.
2. Draft several PL and EN variants internally.
3. Select the strongest pair that satisfies this guide.
4. Present full-screen preview via `docs/workflows/whats-new-workflow.md`.
5. Write files only after explicit owner acceptance.

## Multilingual workflow

Establish meaning first, then write natural PL and EN. Do not translate word-for-word when grammar
or idiom differs. Both versions must convey the same facts.

## Display order

- In `release-notes-data.json`, append new identifiers at the **end** of `unreleased.new` or `unreleased.fixes` as work lands chronologically.
- The app renders each category with the **newest entry at the top** (reverse of storage order).
- Owner previews from `/energia-whats-new` must list bullets in the same newest-first order as the app.
