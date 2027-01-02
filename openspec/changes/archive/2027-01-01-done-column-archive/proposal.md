# Proposal

## Why

Finished work was filed away automatically seven days after it entered Done. That makes Done a
temporary staging column rather than a place teams can use to manage, validate or track completed
work (for example warranty follow-up or impact checks). A board-wide bulk action had been removed
earlier because automatic filing was expected to cover the need; without automatic filing, teams
need a deliberate way to clear a Done column without filing cards one at a time.

## What Changes

- Remove automatic archiving completely: no fixed week, no startup sweep, no stored age and no
  setting. Finished cards stay in Done until a person files them.
- Add a manual **Archive done** action to the header of each delivery cards flow’s top-level Done
  column (and its folded strip). It archives the live finished cards in that column subtree, scoped
  to that one flow, after confirmation naming the count.
- Keep per-item filing and the existing Archive view and restore behaviour. A board-wide Archive
  done control is not added to the secondary bar or the handheld Board actions sheet.

Out of scope: extending the Done header action to the initiatives flow, changing how unfinished
work is cancelled or discovery options are discarded, changing archive retention or restore rules,
and schema or vocabulary API changes.

## Capabilities

### Modified Capabilities

- `board-model`: finished work is never filed automatically; a cards flow’s top-level Done column
  header archives the finished cards in that column and flow.

## Impact

- `src/domain/autoArchive.ts` (removed), `src/store.ts`, `src/App.tsx`
- `src/components/board/LaneBox.tsx`, `src/components/BoardCanvas.tsx` (if needed)
- Store and e2e archive tests, docs, manual and `AGENTS.md`
