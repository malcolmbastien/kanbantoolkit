# Design

## A view-only refusal record

`MoveBlocked` lives beside `wipPrompt` in the store's view state (never persisted): a fresh `id`,
the board id, a headline ("Email verification was not moved" or "2 cards were not moved"), the
domain's message, the unticked criteria texts for a single card, and that card's id. Every store
move path that can return `exit_criteria_open` records it — single `moveCard`, `moveCardsToLane`
and the board handoff — while keeping the existing `announce` sentence. It is cleared by
`dismissMoveBlocked`, ticking a criterion on that card, opening a card, changing board or view, and
any successful move.

## The visible notice

`MoveBlockedNotice` is mounted in `App` beside the other floating surfaces. It is a named,
non-live region (the Announcer already speaks the same sentence) fixed above the bottom chrome,
and lifted above the bulk bar when `multiSelect` is active. It shows the amber warning icon and
headline, the domain sentence, "Still unticked" with the first two criterion texts (full list in
the title and "+N more"), a **Review exit criteria** button that dismisses and calls `openItem`,
and Dismiss / X controls. Nothing in it writes workspace data except the callback that opens the
card.
