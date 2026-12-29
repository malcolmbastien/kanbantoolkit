# Tasks

## 1. Commit action in the option context menu

- [x] 1.1 Make **Commit to** a nested context-menu item and nested handheld sheet page listing the
  board's delivery flows as commit destinations; choosing a flow commits the option and a refusal
  is announced without changing work.
- [x] 1.2 Update the desktop and handheld discovery e2e specs for the nested commit flow,
  including a single-destination Program board and a refusal on open exit criteria.

## 2. Board view navigation

- [x] 2.1 Remove **End-to-end** from `boardViews` so the wide top bar and phone view controls omit
  it while explicit `view=end-to-end` links still render the read-only composition.
- [x] 2.2 Update board-view, phone navigation, discovery and discovery-view tests plus the guides
  and site copy for the two navigation views.

## 3. Work map compactness

- [x] 3.1 Add an area/span compactness cost to the Work map layout so disconnected clusters stay
  together instead of stretching the canvas, and add a regression test for the Team Nova graph.

## 4. Verification

- [x] 4.1 Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`,
  `npm run scan`, `npm run portable`, `npm run build`, `npm run size`, `npm run site:check`,
  `npm run docs:check`, `npm run smoke:node` and `CI=1 npm run test:e2e`.
- [x] 4.2 Archive the change and merge the delta into `openspec/specs/`.
