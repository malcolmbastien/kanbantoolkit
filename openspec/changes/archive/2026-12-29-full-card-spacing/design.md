# Design

## Context

Full card spacing is defined in `Card.tsx`, `CardParts.tsx` and `components/card/CardFooter.tsx`.
The existing board-model spec fixed Full at 6px side padding, a 28px header strip, 6px body
padding, 4px body gap, 4px footer/checklist vertical padding and a `px-2 py-1.5` blocker callout.
Summary and Compact already have their own tighter or separate measures.

## Goals / Non-Goals

**Goals:**

- Make Full cards denser without reducing readable type sizes or touch targets.
- Keep every Full card element aligned to one 4px side edge.
- Leave Summary, Compact, Mini and external dependency cards as they are.

**Non-Goals:**

- Changing card fields, font sizes, icons, avatars or priority squares.
- Changing Summary, Compact or Mini spacing.
- Changing warning or blocked colours.

## Decisions

- **Full inset 4px, Summary/Compact/external 6px.** `CardHeader` takes an explicit `tight` mode
  only for Full cards; Summary keeps its `size="summary"` spacing and external dependency cards
  use the default.
- **Full header strip 26px.** A 3px cap over a 26px strip keeps the header compact while leaving
  the 16px label line room; Summary stays 24px.
- **Body 4px padding and 2px gap.** Rows sit close without colliding; a blocker callout uses
  `px-1.5 py-1` and footer/checklist bands use 2px vertical padding.
- **Chips lose 2px of horizontal padding.** Tags, due chips, sub-task pills, done stamps, links and
  footer chips tighten to `px-1` (Done stamp `px-1.5`), keeping text and icons unchanged.

## Risks / Trade-offs

- A denser card shows more work per column but reduces breathing room; the 16px header label and
  line heights stay unchanged so text remains legible.
- Summary and Full now have different side insets (6px vs 4px) by design; a test pins both.
