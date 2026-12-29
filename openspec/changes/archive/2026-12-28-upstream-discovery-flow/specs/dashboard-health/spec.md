## ADDED Requirements

### Requirement: Dashboard reads delivery work only

The Dashboard SHALL read only delivery work on the board. Discovery options, their dates, assignments, blockers and abandonments SHALL NOT appear in its initiatives table, attention tiles, review list, warnings, health readings or counts.

#### Scenario: A blocked discovery option

- **WHEN** an option in Explore is blocked and overdue
- **THEN** the Dashboard shows no row, attention signal or warning for it

#### Scenario: Discovery discarded

- **WHEN** an option is discarded from discovery
- **THEN** the Dashboard counts and health readings are unchanged

#### Scenario: Delivery health still counts

- **WHEN** a committed delivery card is blocked
- **THEN** the Dashboard shows its attention signal and health reading as before
