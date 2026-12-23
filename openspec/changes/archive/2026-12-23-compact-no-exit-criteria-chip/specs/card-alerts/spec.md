## MODIFIED Requirements

### Requirement: Compact detail draws one line per card

The Detail dial SHALL offer **Compact** between Mini and Summary. A Compact card SHALL be one line:
colour edge, truncated title, blocked mark in the left accent or warning mark, initiative
percentage, due chip and first person. It SHALL draw no exit-criteria chip. Its accessible name and
hover/focus layer SHALL carry type, parent, people, dependencies, exit-criteria counts and warning
reasons. It SHALL still open, drag, take its menu and show selection; the choice is remembered per
board.

#### Scenario: A row reads at a glance

- **WHEN** a board is drawn at Compact detail
- **THEN** each card is one line under 36px tall
- **AND** its title, colour edge, due day and first person are on that line

#### Scenario: A cell with exit criteria

- **WHEN** a Compact card's cell lists exit criteria
- **THEN** its row draws no exit-criteria chip and keeps the `data-card-exit-criteria` state
- **AND** the accessible name and reading layer carry the ticked and total counts

#### Scenario: The row keeps the whole reading

- **WHEN** a Compact card is blocked
- **THEN** its rose left accent carries the blocked mark and no separate Blocked pill takes width from the title
- **WHEN** a Compact card carries a warning
- **THEN** the row shows the warning triangle alone
- **AND** the accessible name and reading layer carry the reason

#### Scenario: Hovering or focusing a Compact row

- **WHEN** a reader hovers or focuses a Compact card
- **THEN** the same reading layer a Mini tile opens is shown beside it
- **AND** the layer takes no pointer events and the row does not change height
- **AND** the row has no native title tooltip to overlap it

#### Scenario: Compact behaves like any card

- **WHEN** a person clicks or drags a Compact card
- **THEN** the drawer opens or the card moves as at any detail
- **AND** the choice survives a reload
