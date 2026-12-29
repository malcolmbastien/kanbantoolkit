# Design

## Context

`Card.tsx` draws four detail levels. Full and Summary initiatives use `data-initiative-stack`,
indigo stack colours, the Target glyph and `Initiative` label. Compact currently uses only a
category accent when one exists; Mini uses the generic type tile.

## Goals / Non-Goals

**Goals:**

- Keep the 24px Compact row height and 24×24 Mini hit area.
- Signal initiative identity through the same stack + Target language at every level.
- Preserve category colour/icon, blocked rose state and the top-right status dot.

**Non-Goals:**

- Adding visible `INITIATIVE` words to Compact or Mini.
- Changing card type icons, priorities, warnings or selection behaviour.
- Changing Full/Summary layouts.

## Decisions

- **Always-present Compact accent.** A bare initiative gets a `CompactInitiativeAccent` with the
  reserved indigo header/cap and a Target glyph; a category keeps `CompactTypeAccent`. Its row
  padding drops to `pl-0` whenever any accent is present.
- **Thin row stack cue.** A 2px `inset-x-1 bottom-0` span in indigo-200 (rose-200 when blocked)
  hints at the bottom stack without changing row height.
- **Mini stacked tile.** The outer 24×24 element keeps focus, drag, marker and click behaviour.
  Inside, a 20px-high `data-initiative-tile` sits over a narrower `data-initiative-stack` peeking
  at the bottom; a centred Target glyph supplies the initiative mark. Category colour tints the
  tile when present, otherwise reserved indigo; blocked uses a rose stack.
- **Hover and accessible naming.** Compact/Mini accessible names include `Initiative`; the hover
  heading adds an Initiative chip plus the category chip when one exists.

## Risks / Trade-offs

- The Compact bottom cue is intentionally subtle so the 24px row and dense list stay quiet; the
  accent slice and Target still carry the identity when the cue is overlooked.
- Mini's visual tile is smaller than its hit area (20px inside 24px); the full 24px remains
  clickable and satisfies the touch/selection floor.
