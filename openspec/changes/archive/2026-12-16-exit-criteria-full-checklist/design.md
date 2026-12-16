# Design

## What the Full card draws

`criteriaStates(item, lane)` in `src/domain/exitCriteria.ts` returns each criterion with the card's
tick state (`{ id, text, done }`). `LaneBox` passes those items with the counts in the card summary
(`exitCriteria: { done, total, items }`), so the Full checklist and the Summary chip read the same
state. `ExitCriteriaChecklist` in `src/components/CardParts.tsx` renders a section after the
`CardFooter` inside the card: an amber-to-emerald header with the counts and a tickable row per
criterion. Each row is a button that stops the pointer and key events at the card's gesture seam,
so ticking never opens, lifts or drags the card; it is disabled when no write is offered (locked
edit mode, inert pick mode, or a read-only Viewer).

## What stays

Summary keeps `ExitCriteriaChip` in its footer band, Compact keeps its compact chip, and Mini keeps
its marker plus accessible/hover reading. The Full `CardFooter` no longer draws the chip (and no
longer draws a band for criteria alone). The card's root `data-card-exit-criteria` state and the
section's `data-exit-criteria` tone remain, and `cardPropsEqual` deep-compares the criteria items so
a tick or text edit redraws the card.
