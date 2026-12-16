## ADDED Requirements

### Requirement: A refused exit-criteria move shows a visible notice

When a move is refused because the card's cell has unticked exit criteria, the app SHALL show a
visible notice naming the card (or the count for a bulk move) and the cell's remaining count,
listing the unticked criteria when one card was refused and offering a way to open its drawer.
The notice SHALL stay until dismissed, the card is opened, its criterion is ticked, a move
succeeds, or the board or view changes. It SHALL NOT block the board or change any work.

#### Scenario: A single card is refused

- **WHEN** a person drags a card out of a cell whose exit criteria are unticked
- **THEN** the card stays in its cell and a visible amber notice names the card and the cell
- **AND** the notice lists the unticked criteria and offers **Review exit criteria**
- **AND** the screen-reader announcement carries the same refusal

#### Scenario: Reviewing from the notice

- **WHEN** the person presses **Review exit criteria**
- **THEN** the card's drawer opens
- **AND** the notice closes

#### Scenario: The notice clears

- **WHEN** the person ticks a criterion on the card, opens the card, dismisses the notice, moves successfully, or changes board or view
- **THEN** the notice is gone

#### Scenario: A bulk refusal

- **WHEN** a group move or board handoff is refused because one card's cell has unticked criteria
- **THEN** the notice says how many cards were not moved and names the cell and remaining count
- **AND** it does not offer a single card's drawer
