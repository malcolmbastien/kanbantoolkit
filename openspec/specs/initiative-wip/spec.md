# initiative-wip Specification

## Purpose

Lets a board show when an initiatives section has reached the load its team chose, without changing how cards move.

## Requirements

### Requirement: An initiatives section counts its own load

An initiatives section SHALL count the initiatives whose derived rollup places them in that section. The count SHALL NOT be the number of cards beneath those initiatives.

#### Scenario: Two initiatives in one section

- **WHEN** two initiatives roll into In Progress and the section has a limit of one
- **THEN** the section reads `2/1`

#### Scenario: A narrowed view does not change the load

- **WHEN** search or filters hide one of the initiatives in a section
- **THEN** the section's count still reflects every initiative the board holds in that section

### Requirement: The section shows at-limit and over-limit states

An initiatives section with a limit SHALL show the same at-limit and over-limit reading a cards column uses. Meeting the limit SHALL be a quiet state; exceeding it SHALL use the warning treatment.

#### Scenario: At the limit

- **WHEN** a section's initiative count equals its limit
- **THEN** it shows the at-limit line and count without hazard tape

#### Scenario: Over the limit

- **WHEN** a section's initiative count is greater than its limit
- **THEN** it shows the over-limit treatment and names the limit

### Requirement: Initiative limits only warn

An initiatives-section WIP limit SHALL NOT hold, refuse or otherwise change a card move that changes an initiative's derived section.

#### Scenario: A card pushes an initiative over the limit

- **WHEN** a person moves a card that would take its parent initiative into a section already at its limit
- **THEN** the card still moves and the section warns on the next render

#### Scenario: Cards-flow limits still apply

- **WHEN** a card moves into a cards lane with an enforced WIP policy
- **THEN** the cards-flow rule still holds or refuses the move according to the board's policy
