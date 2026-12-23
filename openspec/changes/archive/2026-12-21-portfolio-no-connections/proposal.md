# Proposal

## Why

- A portfolio board showed a **Connections** control in its secondary bar (and handheld actions),
  and could draw hierarchy and dependency strings between initiatives. Its reading is how
  initiatives roll up to objectives, not connections between them.

## What Changes

- Remove **Connections** from a portfolio board's secondary bar and handheld Board actions sheet.
- Do not render the Connections overlay on a portfolio strategy map, even when mapped
  initiatives carry hierarchy or dependency links.
- Omit the drawer's **Connections** button when the board behind it is a portfolio.
- Keep the lens on team and program boards, and keep the portfolio's Detail, Edit objectives and
  Board settings controls.

Out of scope: team and program Connections readings, dependency data, strategy-map rollups and
objective editing.

## Capabilities

### Modified Capabilities

- `board-model`: a portfolio's secondary bar omits Connections.
- `dependencies`: a portfolio offers and draws no Connections reading.

## Impact

- `src/components/ManagementBoard.tsx`, `src/components/ItemPanel.tsx`
- `e2e/portfolio.spec.ts`, `e2e/topbar.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
