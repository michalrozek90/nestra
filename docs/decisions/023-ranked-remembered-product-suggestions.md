# 023 — Ranked remembered-product suggestions

## Status

Accepted

## Context

Remembered products already store `usageCount` and `lastUsedAt` for deliberate shopping-list
additions. The catalog list stays ordered by comparison key for management. The add-product field
needs a separate, deterministic suggestion order: up to 10 products when the field is empty, and up
to 10 normalized matches once the person types. A product used many times long ago must not stay
ahead of products used more recently, and a weak text match must not outrank a stronger one only
because its usage count is higher.

## Decision

`rankRememberedShoppingProducts` ranks active remembered products. Archived products are omitted.
An empty or whitespace-only query, after the same comparison-key normalization as product names,
uses the empty-field order. Any other query keeps an exact comparison-key match ahead of a prefix
match, and a prefix match ahead of a substring match. Products that do not match are omitted.

Within one text tier, the score is
`floor(usageCount * 1000 / (1 + whole UTC days since lastUsedAt))`. A missing or invalid
`lastUsedAt`, or a count of zero, scores 0. Equal scores use the later `lastUsedAt`, then the
comparison key, then the product id. The order uses code-unit comparison so the same inputs produce
the same order on every runtime. The result is capped at 10.

`GET /shopping/products/suggestions` returns that ranking for the authenticated user. The catalog
list endpoint is unchanged. Choosing a suggestion submits that product id. Free text still submits
the normalized name, and the existing list write resolves that name to the remembered product.

## Consequences

- Suggestion order changes as days pass even when usage rows do not, because age is part of the score.
- A product used once today outranks a much larger count once that count is old enough for the divisor.
- Clients and the API share one ranking function, so the add field and the endpoint cannot drift.
- Store profiles, row layout, and undo stay outside this ranking.
- Shopping query keys include the authenticated user id. The shopping query hooks remove another account's queries when those hooks mount and when the user id they observe changes. That cleanup is not in the authentication session layer. The user id in the key already keeps one account from reading the other's cached lists or suggestions.
- When the account has no list, adding a product is one server request. It locks that user's shopping lists, creates a list only when none still exists, and adds the product in the same transaction. A failed request leaves no empty list, and two clients adding at the same time share one list.

## Alternatives considered

Ordering only by `usageCount` was rejected because a stale favorite would stay permanently first.
Ordering only by `lastUsedAt` was rejected because repeated use would not matter among recent
products. A database-specific ranking expression was rejected because the client and the API both
need the same rule, including the text tiers.
