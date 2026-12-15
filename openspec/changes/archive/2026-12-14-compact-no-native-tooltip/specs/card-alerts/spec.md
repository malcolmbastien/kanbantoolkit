## MODIFIED Requirements

### Requirement: Compact detail draws one line per card

The Detail dial SHALL offer **Compact** between Mini and Summary. A Compact card SHALL be one line: a coloured edge, truncated title, blocked or warning mark, initiative percentage, due chip and first person. Its type, parent, people, dependencies and warning reasons SHALL be in its accessible name and the hover/focus reading layer, with no native title tooltip on the row. It SHALL still open, drag, take its menu and show selection; the choice is remembered per board.

#### Scenario: A row reads at a glance

- **WHEN** a board is drawn at Compact detail
- **THEN** each card is one line under 36px tall
- **AND** its title, colour edge, due day and first person are on that line

#### Scenario: The row keeps the whole reading

- **WHEN** a Compact card is blocked or carries a warning
- **THEN** the row shows **Blocked** or the warning triangle alone
- **AND** its accessible name and the reading layer carry the reason

#### Scenario: Hovering or focusing a Compact row

- **WHEN** a reader hovers or focuses a Compact card
- **THEN** the same reading layer a Mini tile opens is shown beside it
- **AND** the layer takes no pointer events and the row does not change height
- **AND** the row has no native title tooltip to overlap it

#### Scenario: Compact behaves like any card

- **WHEN** a person clicks or drags a Compact card
- **THEN** the drawer opens or the card moves as at any detail
- **AND** the choice survives a reload
