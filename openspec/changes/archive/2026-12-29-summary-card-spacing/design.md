# Design

## Context

The previous Full-card pass changed side insets to 4px and kept Summary footer padding at 8px
top/bottom, with no gap between the wide initiative label and title. The card face uses one
horizontal inset across header, body, footer and checklist so content aligns down the card.

## Goals / Non-Goals

**Goals:**

- Restore a consistent 6px side inset on every card face.
- Give a Summary initiative title breathing room below its **Initiative** label.
- Shorten the Summary footer band without changing its chips or small avatars.

**Non-Goals:**

- Changing Full vertical padding, gaps or header height.
- Changing Summary body spacing, Compact or Mini spacing.
- Changing footer content or avatar sizes.

## Decisions

- **Restore 6px side insets.** Header strip, Full body/footer/exit criteria and wide initiative
  header/body/footer use `px-1.5`; Summary and Compact already use 6px. Chips keep their tighter
  internal padding from the previous pass.
- **Add `mt-1` to a wide Summary title.** The title sits 4px below the **Initiative** label.
- **Summary footer uses `py-1`.** Four pixels top and bottom replace eight, making a 24px row for
  the 16px chips and small avatars.

## Risks / Trade-offs

- Consistency between card levels returns, at the cost of the slightly wider 4px Full edge; the
  vertical density gains from the previous pass remain.
