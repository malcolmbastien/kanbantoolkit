## ADDED Requirements

### Requirement: Every initiative warning chip carries its expand chevron

Every warning chip in an initiative's drawer warning section SHALL show the expand chevron and
report its expanded state, because every chip opens its reason. A rule that names cards SHALL list
them beneath the reason; a warning with no cards, such as the initiative's own overdue date, SHALL
still open and show its reason.

#### Scenario: Opening a warning with no cards

- **WHEN** a person presses the initiative's own Overdue warning chip
- **THEN** the chip rotates its chevron and reports itself expanded
- **AND** the panel shows its reason with no empty card list

#### Scenario: A warning with cards

- **WHEN** an initiative warning rule names cards to act on
- **THEN** its chip carries the same chevron
- **AND** opening it shows its reason followed by its cards
