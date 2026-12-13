# Tasks

## 1. The vocabulary

- [x] 1.1 Add `icon` to `Tag` in `src/domain/types.ts`, with the comment updated.
- [x] 1.2 Seed *security* (shield) and *tech-debt* (wrench) in `src/domain/seed.ts`.

## 2. Persistence

- [x] 2.1 Migration `0054_tag_icon.sql` and `REQUIRED_SCHEMA` 54, with the schema comment.
- [x] 2.2 Server: write only known icon keys in both tag write paths (`structure.ts`, `write.ts`), read the column in `read.ts`.
- [x] 2.3 Store: `addTag` takes the optional icon.

## 3. The surfaces

- [x] 3.1 Board settings, Tags tab: the popover trigger in each tag row and in the new-tag row.
- [x] 3.2 Card face: the custom glyph replaces the generic tag mark in `TagChips`; the pip comparison reads the icon.
- [x] 3.3 Drawer, picker, filter and search results: the icon beside the name in the tag's colour.

## 4. The proof

- [x] 4.1 Unit: the icon round-trips `addTag`/`updateTag` (set and cleared); the server write guard drops an unknown key.
- [x] 4.2 E2E: a seeded icon on the card face and in the tag picker; the popover setting and clearing an icon in Board settings.
- [x] 4.3 Docs: `docs/using.md` where tags are introduced.

## 5. Checks

- [x] 5.1 `npm test`
- [x] 5.2 `npm run typecheck`
- [x] 5.3 `npm run lint`
- [x] 5.4 `npm run spec:validate`
- [x] 5.5 `npm run scan`
- [x] 5.6 `npm run portable`
- [x] 5.7 `npm run build`, `smoke:node`, and the touched e2e specs
