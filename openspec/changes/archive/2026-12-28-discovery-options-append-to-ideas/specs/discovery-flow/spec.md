# discovery-flow Specification

## ADDED Requirements

### Requirement: A new option lands at the bottom of Ideas

Creating an option in Ideas SHALL append it after every option already in that cell, including
older placements without an explicit rank. Under the board's manual order it SHALL appear at the
bottom of Ideas, and later moves, reorders or chosen sorts SHALL treat it like any other option.

#### Scenario: Adding an option to seeded Ideas

- **WHEN** a person creates a new option on a board whose Ideas column already holds unranked options
- **THEN** the new option sits below every existing option in Ideas

#### Scenario: Adding a second option

- **WHEN** a person creates another option in Ideas
- **THEN** it appends below both the seeded options and the first new option
