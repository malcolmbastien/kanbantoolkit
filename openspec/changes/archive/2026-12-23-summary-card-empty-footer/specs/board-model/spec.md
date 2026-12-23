## ADDED Requirements

### Requirement: A Summary card draws a footer only when it has foot content

At Summary detail a card SHALL draw its footer band only when it carries a due date, an
exit-criteria chip or assigned people. When it has none of those, the card SHALL end at its title
row with no empty bordered footer band. When people are the only footer content the band SHALL
still be drawn.

#### Scenario: A bare Summary card

- **WHEN** a Summary card has no due date, exit criteria or assigned people
- **THEN** no footer band is drawn
- **AND** the card ends at its title row

#### Scenario: A Summary card with foot content

- **WHEN** a Summary card has a due date, an exit-criteria chip or assigned people
- **THEN** the footer band is drawn with that content
