## MODIFIED Requirements

### Requirement: Cards in flight is a compact oldest-in-stage list

The Work in progress section SHALL present open delivery cards as a compact list ordered oldest in
stage first, showing type mark, title, stage, blocked marker, age in stage, age since commitment
and whether the card is past or approaching that stage's historical p85. Every in-flight card SHALL
be rendered in a five-row-height list with its scrollbar shown by default.

#### Scenario: Reading the in-flight list

- **WHEN** a person opens the Work in progress section
- **THEN** the list shows the oldest cards in stage first with stage and p85 context
- **AND** all in-flight cards are reachable through its visible scrollbar

#### Scenario: Expanding the list

- **WHEN** more than five cards are in flight
- **THEN** the list scrolls inside its five-row height
- **AND** the paired WIP and age panel keeps the same height and position
