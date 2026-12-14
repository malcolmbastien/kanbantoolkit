# Tasks

- [x] 1. Foundation: the three conditions as variants and hooks, the `tap` utility, 16 px fields on a coarse pointer, the phone type scale, safe areas, the theme colour, the `Sheet`, the `phone` e2e project and its audit helpers. Verified by `viewport.test.ts` and `e2e/phone/foundation.spec.ts`.
- [x] 2. The shell in a narrow window: a one-row top bar that names the board, the views as a bar at the bottom, More, New, the inbox, the search over all boards and the palette as sheets and layers. Verified by `e2e/phone/shell.spec.ts`.
- [x] 3. Panels cover a handheld screen and the board's toolbar is one row. Verified by `e2e/phone/panels.spec.ts` and `e2e/phone/toolbar.spec.ts`.
- [x] 4. A flow shows one column at a time, with a strip of its columns; Mini is the overview. Verified by `columnStrip.test.ts` and `e2e/phone/board.spec.ts`.
- [x] 5. A card is lifted by press and hold, pages at the edge, opens its menu when let go in place; Move to, Select and the card panel's Column control. Verified by `touchLift.test.ts` and `e2e/phone/move.spec.ts`.
- [x] 6. Timeline, tables, charts, Home and Admin fit a narrow window; nothing left to hover or keys alone; the audit passes on every screen. Verified by `e2e/phone/views.spec.ts`.
- [x] 7. The guides, the conventions in `AGENTS.md`, the spec index; `typecheck`, `lint`, `test`, `spec:validate`, `portable`, `docs:check`, `site:check`, `build` and both e2e projects.
- [ ] 8. Check the gestures on a real phone in Safari and in Chrome, then archive the change.
