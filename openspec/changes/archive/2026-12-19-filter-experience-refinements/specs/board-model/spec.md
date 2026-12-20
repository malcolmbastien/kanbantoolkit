## MODIFIED Requirements

### Requirement: An active card filter shows a floating notice on the board

While a card filter is active on a team board and the filter drawer is closed, a floating notice
over the board SHALL say **Filters active**, state how many cards are shown against the board's
live cards (and the dimmed count in Dim mode), and offer **Clear filters**. It SHALL stay visible
while the drawer is closed, hide while the filter drawer is open, and disappear when the filter is
cleared; with no active filter it SHALL NOT appear.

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

### Requirement: An active saved filter is marked and cleared without deleting it

A saved filter matching the active filters SHALL be highlighted with a check mark and an
**Active** label. The filter summary above the saved list SHALL offer **Clear filters**, which
deactivates the filters without deleting the saved entry. Deleting a saved filter SHALL use a
delete-labelled trash control behind a confirmation and SHALL leave active filters unchanged.

#### Scenario: A saved filter is active

- **WHEN** a person applies a saved filter
- **THEN** its row is highlighted with a check and **Active** label
- **AND** the summary above the saved list offers **Clear filters**

#### Scenario: Clearing the active saved filter

- **WHEN** the person presses **Clear filters** in the summary
- **THEN** the filters are cleared while the saved filter stays in the list
- **AND** the row is no longer marked **Active**

#### Scenario: Deleting a saved filter

- **WHEN** the person presses the trash control for a saved filter
- **THEN** a confirmation names the saved filter and says active filters stay as they are
- **AND** cancelling keeps the filter, while confirming deletes it without clearing active filters

## ADDED Requirements

### Requirement: The Filters control carries no count badge

The board's **Filters** control SHALL show its icon and label and its drawer-open state only. It
SHALL NOT show a number of active filter categories, and its accessible name SHALL be **Filters**
whether or not a filter is active. The filter drawer summary and the closed-drawer floating notice
SHALL carry the card counts.

#### Scenario: A filter is active

- **WHEN** any card filter is active on a wide or handheld board
- **THEN** the Filters control still reads Filters with no number badge
- **AND** its accessible name is Filters

### Requirement: Filter-dimmed cards are context only

Cards left in their lanes by a filter's **Dim** mode SHALL be context only: visible at reduced
emphasis, but unable to open, be selected, drag, take keyboard focus, open a context menu, show a
hover preview, follow an external link or tick exit criteria while the filter is active. Clearing
the filter or changing it so they match SHALL restore interaction; **Hide** still removes them.

#### Scenario: A dimmed card does not respond

- **WHEN** a person clicks, shift-clicks, right-clicks, focuses or drags a filter-dimmed card
- **THEN** no drawer opens, no selection or card menu appears, and the card does not move
- **AND** its exit criteria cannot be ticked

#### Scenario: Clearing restores the card

- **WHEN** the filter is cleared or the card matches the active filter
- **THEN** the card regains its normal interaction and can be opened and selected
