# Proposal

## Why

A program board coordinates two different populations: the initiatives it tracks itself, and the initiatives carried by the boards it links. The dashboard currently shows the program's own initiatives in both the Initiatives table and Needs attention, while the linked work appears only in bands on the board.

## What Changes

- On a **program** board, the Initiatives table stays the initiatives placed on that board.
- **Needs attention** reads the initiatives from the boards the program links, excluding the program's own initiatives, archived work and finished work. Each linked row names the board that carries it, and opening the row opens that board.
- The linked band is its own list: it is not merged into the program's Initiatives table.
- The all tile is **All linked** and counts the linked initiatives with a signal.
- A **portfolio** board keeps the attention filter over its own initiative table, including **All warnings**.
- A **team** board keeps its separate review list of cards.
- `boardAttention` keeps its existing meaning for the workspace card and the API; the dashboard uses the linked reading only for a program board.

Out of scope: changing the attention rules, linking or unlinking boards, and showing cards from linked team boards in this list.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `dashboard-health`: the program dashboard's tracked and linked populations, and the portfolio/team readings they replace.

## Impact

- `src/domain/attention.ts`, `src/domain/attention.test.ts`
- `src/components/ManagementDashboard.tsx`
- `e2e/dashboard.spec.ts`
- `docs/warnings.md`, `docs/board-types.md`
- `openspec/specs/dashboard-health/spec.md`
