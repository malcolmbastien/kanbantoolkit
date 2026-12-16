## MODIFIED Requirements

### Requirement: A refused exit-criteria move shows a visible notice

When a move is refused because the card's cell has unticked exit criteria, the app SHALL show a
visible notice naming the card (or the count for a bulk move) and the cell's remaining count,
listing the unticked criteria when one card was refused. The notice SHALL dismiss itself after a timer and MAY be dismissed manually sooner. It SHALL also close when the card is opened, its
criterion is ticked, a move succeeds, or the board or view changes. It SHALL NOT block the board
or change any work.

#### Scenario: A single card is refused

- **WHEN** a person drags a card out of a cell whose exit criteria are unticked
- **THEN** the card stays in its cell and a visible amber notice names the card and the cell
- **AND** the notice lists the unticked criteria and offers manual dismissal
- **AND** the screen-reader announcement carries the same refusal

#### Scenario: Reviewing from the notice

- **WHEN** the notice is visible
- **THEN** it does not offer a button to open the card's drawer
- **AND** the card can still be opened from the board

#### Scenario: The notice clears

- **WHEN** the person dismisses it manually, its timer elapses, they tick a criterion on the card, open the card, move successfully, or change board or view
- **THEN** the notice is gone

#### Scenario: A bulk refusal

- **WHEN** a group move or board handoff is refused because one card's cell has unticked criteria
- **THEN** the notice says how many cards were not moved and names the cell and remaining count
- **AND** it does not offer a single card's drawer
