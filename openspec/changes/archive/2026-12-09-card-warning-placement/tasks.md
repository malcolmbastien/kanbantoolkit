# Tasks

## 1. Full cards

- [x] 1.1 Move a team card's Late start, Unowned and rolled-up blocked badges into the header's top-right cluster; verify `e2e/card.spec.ts`.
- [x] 1.2 Do not draw aggregate health badges on an initiative card; verify its child pips carry the warning/blocked markers in `e2e/initiative.spec.ts`.
- [x] 1.3 Keep the blocker-reason box in the body; verify the blocked-card e2e still sees the reason.

## 2. Blocked precedence

- [x] 2.1 Suppress warning badges, the Summary triangle and the Mini warning marker on a blocked card; verify `e2e/detail.spec.ts` at Full, Summary and Mini.

## 3. Documentation and checks

- [x] 3.1 Document the placement and precedence in `docs/warnings.md` and `docs/reading-a-board.md`, and index the capability in `docs/specs.md`; verify `npm run docs:check`.
- [x] 3.2 Archive the change so `openspec/specs/card-alerts/spec.md` is current; verify `npm run spec:validate`.
- [x] 3.3 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`, `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check`, `npm run smoke:node` and the card, detail and initiative e2e specs.
