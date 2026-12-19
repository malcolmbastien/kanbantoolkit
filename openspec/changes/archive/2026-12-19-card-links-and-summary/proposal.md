# Proposal

## Why

Three card-face observations from using the board together:

- A card whose chain serves an objective names the objective under **Rolls up to**, but outside a
  portfolio board that row is disabled and says objectives live on a portfolio board. It should
  lead there.
- Pressing an initiative card's hierarchy and connections badge opened the side drawer, covering
  the hierarchy the reader asked to see.
- At **Summary** an initiative card spelled out “N items below” above the progress bar. The bar
  and percentage already carry the reading, and the line costs scarce vertical space.

## What Changes

- An objective row in a card's Relationships chain opens a portfolio board at that objective: the
  current portfolio board when one is open, else the first active portfolio board. The side drawer
  closes before the portfolio's strategy map scrolls to the objective.
- An initiative card's hierarchy and connections badge scopes the Connections lens to that
  initiative without opening the side drawer; a second press clears the scope. A regular card's
  waiting-on badge keeps opening the Relationships drawer.
- At Summary detail an initiative card keeps its progress bar and percentage but drops the
  “N items below” line; the bar's accessible label keeps the counts.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: the objective on a card's chain links to the portfolio board that reads
  it.
- `board-model`: the initiative connections badge is a drawer-free lens toggle and Summary cards
  omit the item-count line.

## Impact

- `src/domain/board.ts`, `src/components/ItemPanel.tsx`, `src/components/Card.tsx`, `src/store.ts`
- Domain, store and component tests; Playwright portfolio, initiative and detail specs
- `docs/board-types.md`, `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
