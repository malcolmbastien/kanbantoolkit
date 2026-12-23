# Proposal

## Why

- The solid type band from the previous card pass was a heavy dark bar competing with card titles.
- The Soft Tint + Cap pattern keeps the type scannable with a 4px saturated cap and a softly tinted
  header strip, while giving the card body a clean white ground even when blocked.

## What Changes

- Replace the solid type band with the Soft Tint + Cap header on Full and Summary: a 4px cap, a
  tinted strip carrying the 15px type icon and uppercase type name, and at most one status pill
  plus a 20px bordered priority square on the right.
- Move `Waiting on N` to the parent row in the body; move secondary warnings to a body row.
- Give blocked cards a rose-300 outer border, rose-200 header hairline and white body/footer, with
  the rose wash confined to the Blocked pill and rose-50 blocker callout.
- Put regular Full cards' tags, sub-task progress and 24px `gap-1` avatars in a body meta row,
  leaving a white `border-slate-100` footer; keep wide initiative tags and people in their footer.
- Use the same cap + strip for initiative kinds and external dependency identities.

Out of scope: field semantics, drawer type chip, warnings counts/reasons, rollup, WIP and metrics.

## Capabilities

### Modified Capabilities

- `board-model`: card type header tokens, priority square, meta row and footer, tags placement,
  and blocked card treatment.
- `card-alerts`: one status pill in the header strip, further warnings in the body, blocked
  supersedes all warnings.
- `appearance`: the dark-theme type signal is the soft-tint strip and cap.

## Impact

- `src/lib/colors.ts`, `src/components/CardParts.tsx`, `src/components/Card.tsx`,
  `src/components/card/CardFooter.tsx`, `src/components/BoundaryWorkflow.tsx`
- `e2e/card.spec.ts`, `e2e/detail.spec.ts`, `e2e/design.spec.ts`
- `src/components/Card.test.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`
