# Proposal

## Why

- A Full card listed its tags inside the body above the footer rule, separate from the other
  compact facts a reader scans at the foot. Putting them at the left of the footer keeps the
  card's vocabulary in the band with the due date, checklist, link, Done stamp and people.

## What Changes

- Move tags from the Full card body into the left side of its footer band, ahead of the other
  foot facts; a foot holding only tags is still drawn. This applies to regular cards and wide
  initiative cards alike; Summary still shows no tags.

Out of scope: changing tag editing, filtering, colours, icons, mentions or metrics.

## Capabilities

### Modified Capabilities

- `board-model`: a Full card's tags sit at the left of its footer band.

## Impact

- `src/components/Card.tsx`, `src/components/card/CardFooter.tsx`
- `src/components/Card.test.ts`, `e2e/card.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
