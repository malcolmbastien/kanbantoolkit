# Proposal

## Why

The Flow view answers how cards move through a team's cards flows, but the wider organisation plans
in **initiatives** — slower outcomes whose delivery is measured in periods, not days. Nothing in the
application read the historical delivery of initiatives or answered the two questions a quarter
planning session asks: how many can this board realistically deliver by a date, and when are the
open ones likely to finish?

## What Changes

- Add a board **Planning** view for team and program boards. It reads the board's top-level
  initiatives, archived completed ones included, and their leaves wherever those leaves live.
- Derive historical delivery from the same recorded moves Flow uses: commitment is the first leaf
  leaving Backlog, delivery is every leaf reaching Done, and delivery time is the difference.
  Show delivered throughput per four-week period, the delivery-time distribution, and the open and
  delivered initiative lists. Clicking a row opens its item panel.
- Add Monte Carlo initiative forecasts over the delivered sample: when all open initiatives are
  done, how many can be delivered by a date at 50/85/95% confidence, and the chance of delivering
  at least a planned count. Also show each open initiative's historical finish reference.
- Give the view its own URL reading — the four-week window (6, 12, 24 periods or all history) and
  the initiative kind — and add a workspace-wide moves read so an instance can follow leaves on
  other boards.
- Seed Team Atlas and the Growth value stream with completed initiative history so Planning has a
  real sample on first visit.

## Capabilities

### Modified Capabilities

- `metrics`: Flow stays cards-only; Planning is the lighter initiative-level reading, with its own
  clocks, grain and forecasts.

### Added Capabilities

- `initiative-planning`: the Planning view's population, clocks, charts, forecasts, URL reading
  and availability rules.

## Impact

- Domain: `src/domain/initiativePlanning.ts`, `src/domain/planningWindow.ts`
- UI/store/URL: `src/components/PlanningView.tsx`, `BoardViews`, `TopBar`, `PhoneTopBar`, `App`,
  `store`, `store/view`, `lib/url`, `lib/useUrl`, `lib/title`
- Server/client history: workspace-wide `GET /api/workspace/movements` and `fetchMovements()`
- Seed, tests, docs and specs
