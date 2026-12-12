# Tasks

## 1. Storage

- [x] 1.1 Add `color` and `related_ids` to `items` (migration 54) and raise `REQUIRED_SCHEMA`.
- [x] 1.2 Validate, write and read both values; drop a colour that is not six hex digits, and the card's own id and repeats from the related list.
- [x] 1.3 Name both fields in change events.

## 2. Behaviour

- [x] 2.1 Add `relatedOf` to the domain, reading a relation from either side.
- [x] 2.2 Add store actions `setItemColor`, `addRelated` and `removeRelated` (removal on both sides).
- [x] 2.3 Show the colour as a strip on the card; add the colour choice and the Related section to the drawer.

## 3. Documents and checks

- [x] 3.1 Update `docs/data-model-v2.md`.
- [x] 3.2 Run typecheck, lint, tests, spec:validate, scan, portable and docs:check.
