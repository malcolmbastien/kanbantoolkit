## MODIFIED Requirements

### Requirement: Cards in flight is a compact oldest-in-stage list

The Work in progress section SHALL present open delivery cards as a compact list ordered oldest in
stage first, showing type mark, title, stage, blocked marker, age in stage, age since commitment
and whether the card is past or approaching that stage's historical p85. It SHALL show five cards
initially and a control to reveal all in-flight cards within that five-row height, scrolling
inside the list.

#### Scenario: Reading the in-flight list

- **WHEN** a person opens the Work in progress section
- **THEN** the list shows the oldest cards in stage first with stage and p85 context
- **AND** choosing **View all** reveals the remaining in-flight cards

#### Scenario: Expanding the list

- **WHEN** a person reveals all in-flight cards
- **THEN** the list scrolls inside its five-row height
- **AND** the paired WIP and age panel keeps the same height and position
