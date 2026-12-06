# Design

## Context

`ManagementDashboard` builds each initiative row from the same `initiativeHealth` the drawer and card badges use. Its initiative cell also used `childSymbols` and `ChildPip` to repeat the children's stages. `ItemPanel` computes card warnings from `attentionSignals`, which reads the card and its links but has no notion of a parent initiative's commitment, so a parent-only fact such as `uncommitted` cannot appear there.

## Goals / Non-Goals

**Goals:**

- Remove the duplicate child reading from the initiative cell.
- Let a card show the parent reasons that name it, without inventing a second rule.
- Keep the dashboard and drawer on the same health vocabulary.

**Non-Goals:**

- Changing the health rules or the board's own initiative card pips.
- Adding a new attention key or tile.
- Storing a parent warning on the card.

## Decisions

- **The initiative cell keeps the count, not the pips.** Child initiatives still matter to the rollup, so the count remains as context. The pips were a second stage reading, which Work progress and Health already answer.
- **The dashboard reason names its items.** A health flag already carries the item ids it found. The dashboard adds their titles to the reason's `title`, so the hover that explained the rule also names the work.
- **The card asks its initiative ancestors.** `ItemPanel` walks `lineageOf` upward, runs `initiativeHealth` on each initiative ancestor, and keeps flags whose `items` name the card. The nearest ancestor wins each flag, so the same fact from a top-level and a nested initiative is not printed twice.
- **The card's own rules win.** If the card already shows blocked, waiting, late start or unowned, the parent section skips that flag. The parent section is for facts the card cannot see about itself.
- **No new state.** The parent reading is computed when the panel opens, from the same graph and the same health function.

## Risks / Trade-offs

- Opening a card now computes health for its initiative ancestors. The panel only does this for a non-initiative, non-archived, unfinished card, and the ancestor chain is short; the card's own warnings are unaffected.
- The parent section can name an initiative the reader is not looking at. The name is a link to that initiative on its board, so the warning remains actionable.
