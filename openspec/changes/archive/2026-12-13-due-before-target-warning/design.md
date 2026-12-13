# Design

## Context

The timeline already reads "due before target" (`TimelineBar.dueBeforeTarget`, and the requirement in the timeline spec): a due date earlier than the target end, or earlier than the only target date when there is no end. The drawer composes its warnings from `attentionSignals` for a card and from initiative health plus the item's own signals for an initiative (`useItemWarnings`). A due date before the target is a fact about the item itself — neither health-below nor a parent finding — so it belongs with the item's own signals, beside Overdue and Late start.

## Goals / Non-Goals

**Goals:**

- One rule, read wherever the drawer composes warnings: for a card's own list and for an initiative's own list alike.
- The same early condition the timeline uses, so "due before target" cannot mean two things on two surfaces.

**Non-Goals:**

- A badge on the card face or a tile in the dashboard's attention band. Both keep their existing vocabularies — the band's tiles are built to divide evenly at every width, and eight signals would ragged-edge that grid. The full sentence lives in the drawer.
- A health flag below an initiative. This is the initiative's own promise against its own plan, as its own Overdue already is — not a finding about the work below it.

## Decisions

- **The rule lives in `due.ts`, beside `lateStartDay`.** Both are readings of a stored day against a stored window; the arithmetic is written once there and the timeline's condition is restated from it in words, not copied as code.
- **A watch, not a risk.** Nothing has been missed yet: the plan simply ends after the promise. That is Late start's tone, and the drawer already reads watch warnings in amber.
- **Composed in the drawer hook, like the dependents row.** `useItemWarnings` already composes one drawer-only reading (items depending on this one) from domain facts; Due before target follows it — the rule in `due.ts`, the words in the hook — for a card's own list and, prefixed `own-`, for an initiative's.
- **Initiatives raise it as their own warning.** The initiative drawer list already admits the item's own Overdue and Late start beside the health flags; Due before target joins them as an own reading, not a health flag.

## Risks / Trade-offs

- An item can now carry both Due soon (or Overdue) and Due before target in its drawer. They are different facts — one about today, one about the plan — and the drawer already lists several signals side by side.
- The board and dashboard readings do not count this condition. That is deliberate: the request is for the drawer to name the inconsistency where a person can act on the dates, and the timeline already shows it on the board.
