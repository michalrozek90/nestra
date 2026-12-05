# 022 — Shopping Undo

## Status

Accepted

## Context

Buying or removing a Shopping row and deleting a list or preset share a five-second Undo
window. The existing write APIs permanently delete rows or entities. Recreating them after Undo
could change their IDs, quantities, order, metadata, or shopping usage statistics.

## Decision

One queue lives in the Shopping navigator. An action provides the target and a deferred commit
that uses the existing Shopping mutation. The queue exposes pending targets for Shopping views
to hide while the action is undoable or its commit is in flight. Views apply this filter when
deriving visible rows and entities from their query data. Commit callbacks update or invalidate
the affected query data before resolving. Use the remembered product ID as a preset entry's
removal ID because replacing a preset's contents can regenerate its entry IDs.

Undo drops the pending targets as a batch, revealing the same records with their existing state.
Compatible rows from the same list or preset share a deadline. An incompatible action or an
expired window moves the previous batch to the commit queue. Commits run in enqueue order.
A failed commit stops hiding its target and is reported in the same snackbar.

## Consequences

- Detail and overview screens can share one snackbar above the navigation bar.
- Undo requires no restore API, write, snapshot reconstruction, or usage event.
- A session that ends before a deferred request starts leaves the original record in storage.

## Alternatives considered

Deleting immediately and recreating records on Undo would require restore endpoints or writes
that can change stored IDs, positions, and usage statistics. Keeping records in the server
until the undo window closes preserves those values and uses the existing mutations.
