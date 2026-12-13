# Tasks

## 1. The comparison

- [x] 1.1 Add `draftChanged` to `src/store.ts`, comparing boards, flows, lanes, placements and board id against the draft snapshot by content.
- [x] 1.2 Unit tests: unchanged at entry, changed by a design edit, unchanged again when the edit is undone, and unchanged by a same-value recommit.

## 2. The bar

- [x] 2.1 `App` computes the boolean memoised on the design slices and passes it to `TopBar`.
- [x] 2.2 `TopBar` disables Save while nothing has changed, with the reason in its title.

## 3. The proof

- [x] 3.1 E2E: Save disabled on entering Edit layout, enabled after a split, disabled again when the split is removed back to the original.
- [x] 3.2 `docs/using.md`: one clause where Edit layout is introduced.

## 4. Checks

- [x] 4.1 `npm test`
- [x] 4.2 `npm run typecheck`
- [x] 4.3 `npm run lint`
- [x] 4.4 `npm run spec:validate`
- [x] 4.5 `npm run scan`
- [x] 4.6 `npm run portable`
- [x] 4.7 The touched e2e specs
