## ADDED Requirements

### Requirement: Timeline rows can be reordered manually within a group

Sort within groups SHALL offer **Manual order**. In that mode rows inside a group SHALL offer
up/down buttons, Alt+↑/↓ on the focused row name, and a drag grip on a wide window. Reordering
SHALL change only view state, SHALL be stored in the URL (`tlorder`) and saved views, and SHALL
NOT write work.

#### Scenario: Moving a row down

- **WHEN** a person chooses Manual order and presses the down control on a row
- **THEN** that row swaps with its next sibling inside the group
- **AND** the URL carries the order and a reload keeps it

#### Scenario: Keyboard and drag

- **WHEN** a focused row name receives Alt+ArrowUp, or its drag grip is dragged one row down
- **THEN** the row moves one place in the manual order

### Requirement: Timeline group expansion is addressable and saved

Explicit group expansion and collapse choices SHALL be stored in the URL (`tlopen` for expanded
groups, `tlclosed` for collapsed groups) and in saved timeline views, restored on reload and from
a shared link, and reset when the board changes. Groups without an explicit choice SHALL keep
their board's default state.

#### Scenario: Reloading an expanded Team group

- **WHEN** a person expands an initiative on a Team timeline and reloads the page
- **THEN** the group stays expanded and the URL carries `tlopen` for that group

#### Scenario: Saved view with groups collapsed

- **WHEN** a person saves a view with groups collapsed and applies it later
- **THEN** those groups restore collapsed
