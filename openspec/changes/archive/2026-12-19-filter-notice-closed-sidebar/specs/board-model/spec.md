## MODIFIED Requirements

### Requirement: An active card filter shows a floating notice on the board

While a card filter is active on a team board and the filter drawer is closed, a floating notice
over the board SHALL say **Filters active**, show the active-filter count, state how many cards are
shown against the board's live cards (and the dimmed count in Dim mode), and offer **Clear filters**.
It SHALL stay visible while the drawer is closed, hide while the filter drawer is open, and
disappear when the filter is cleared; with no active filter it SHALL NOT appear.

#### Scenario: Filtering with the drawer closed

- **WHEN** a person applies a card filter and closes the filter drawer
- **THEN** the floating **Filters active** notice stays over the board
- **AND** it names the shown count against the board's total cards, and the dimmed count in Dim
  mode

#### Scenario: The drawer is open

- **WHEN** a person opens the Card filters drawer while a filter is active
- **THEN** the floating notice is hidden, leaving the drawer's own summary as the single count
- **AND** closing the drawer shows the notice again

#### Scenario: Switching to Hide

- **WHEN** the person switches the filter mode to **Hide**
- **THEN** the notice states the shown count alone, without the dimmed suffix

#### Scenario: Clearing from the notice

- **WHEN** the person presses **Clear filters** in the notice
- **THEN** the filters are cleared, the notice disappears, and the board shows every card

#### Scenario: A phone touch target

- **WHEN** the notice is shown on a phone
- **THEN** its Clear control is at least 44 px tall and wide
