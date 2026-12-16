# Proposal

## Why

The Full card face is the place a team works a card, so a count chip in its footer is a weaker
reading than showing the actual exit-criteria checklist where the work happens. Summary keeps the
compact chip; Full shows the list.

## What Changes

- **Full** cards whose cell lists exit criteria draw a new checklist section below the card footer:
  one row per criterion with its text and tick state, and a header with the ticked/total counts.
  Pressing a row toggles that criterion directly without opening the card, dragging it or changing
  its placement. Rows are disabled while the card is locked (edit layout) or read-only (Viewer).
- **Summary** keeps the existing exit-criteria chip in its footer band; **Compact** keeps its
  compact chip; **Mini** keeps its marker and reading. The amber-to-emerald tone and the 0/0 absent
  rule are unchanged.
- The card summary carries the criteria items (id, text, ticked); the Full foot no longer draws an
  exit-criteria chip, and the card memo compares the list so ticking or editing a criterion updates
  the card face.

Out of scope: editing or adding criteria on the card face (lane settings still configure them),
changing Summary/Compact/Mini, and any server or API change.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a Full card shows the exit-criteria checklist below its footer; the other levels
  keep their chip/marker.

## Impact

- `src/domain/exitCriteria.ts`, `src/components/{Card,CardParts}.tsx`, `src/components/card/CardFooter.tsx`, `src/components/{BoardCanvas,board/LaneBox}.tsx`
- `src/domain/exitCriteria.test.ts`, `src/components/Card.test.ts`, `e2e/exit-criteria.spec.ts`
- `docs/{reading-a-board,using,data-model-v2}.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
