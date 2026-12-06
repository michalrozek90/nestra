# 025 — Manual shopping list order

## Status

Accepted

## Context

A shopping list already stores a position for each product. Store-profile sorting rewrites those
positions from category order. A person also needs one list to keep a custom order without
changing product names, categories, or quantities.

## Decision

Each shopping list has a sort mode, `store_profile` or `manual`. Existing lists stay in
`store_profile`. Choosing Manual keeps the positions the person is already looking at. Choosing a
store profile again rewrites positions from that profile, or from the last chosen profile, or from
the built-in category order. Missing categories stay at the end. Product ids, names, categories,
and quantities stay the same.

While Manual is active, a new product is appended, a merged duplicate keeps its row and position,
and a preset appends only products that were not already on the list. Replacing the order is
rejected unless the list is manual, and the replacement must name every current row once. A product
hidden by the undo window stays at its previous index, so Undo reveals that same row.

## Consequences

- Manual order is per list and survives leaving the screen.
- Store-profile sorting can be selected again without a separate restore snapshot.
- Later category sorting must leave lists in Manual mode untouched.

## Alternatives considered

Storing the manual order only on the device was rejected because another session has to see the
same list. Recreating removed rows on Undo was rejected because that can change ids and positions.
