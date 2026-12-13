# Tasks

## 1. The icon set

- [x] 1.1 Grow `TYPE_ICON_OPTIONS` in `src/domain/typeIcons.ts` and the glyph map in `src/components/TypeIcon.tsx`; retune the popover height.

## 2. The edit row

- [x] 2.1 Board settings Tags tab: display rows like card types (dot, icon, name, count, pencil, delete); the pencil swaps in the Save/Cancel edit row with local name/colour/icon state.

## 3. Deletion

- [x] 3.1 `removeTag` strips the tag from every item carrying it and removes the definition in one set, recording the name.
- [x] 3.2 Board settings: an in-use tag's delete warns with its count before confirming; an unused tag deletes at once.

## 4. The proof

- [x] 4.1 Unit: an in-use tag deletes and leaves its cards; a cancelled edit changes nothing.
- [x] 4.2 E2E: edit a tag through the pencil row (cancel keeps, save applies); delete an in-use tag through the warning and see it leave the card.
- [x] 4.3 Docs: `docs/using.md` where tags are introduced.

## 5. Checks

- [x] 5.1 `npm test`
- [x] 5.2 `npm run typecheck`
- [x] 5.3 `npm run lint`
- [x] 5.4 `npm run spec:validate`
- [x] 5.5 `npm run scan`
- [x] 5.6 `npm run portable`
- [x] 5.7 The touched e2e specs
