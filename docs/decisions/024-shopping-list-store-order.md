# 024 — Shopping list store order

## Status

Accepted

## Context

A shopping list already stores an optional store profile id, and preset application can insert new
rows into that profile's category order. Opening a list, adding a product, changing a remembered
product's category, or choosing another profile did not keep the whole list in that order. A list
with no explicit profile also had no defined category order on first use.

## Decision

Every shopping list is ordered by category. The category sequence is the list's explicit store
profile when it still belongs to the user. Otherwise it is the user's last explicitly selected
profile. Otherwise it is the built-in category order, followed by that user's custom categories.
Categories that are missing from an older profile stay at the end, in that same default order.

Within one category, the previous row position is the insertion order. A newly added product is
placed after the products already in its category. Changing a remembered product's category moves
that row to the end of the new category and does not change its quantity or product id. Choosing a
profile for a list rewrites row positions and records that profile as the last explicit choice.
Lists with no explicit profile then follow the new choice. Renaming a list or changing a quantity
does not.

## Consequences

- The first list has a stable category order before any store profile exists.
- Manual ordering of a whole list remains a separate list-specific position edit.
- Deleting the selected profile clears that choice and the affected lists fall back to the next
  valid order.

## Alternatives considered

Sorting only while rendering, without rewriting positions, was rejected because later manual
ordering needs the stored positions to be the order the person last saw. Copying the last-used
profile id onto every list that had none was rejected because opening or inheriting a layout is
not an explicit assignment.
