## MODIFIED Requirements

### Requirement: A board card reads its work quietly

A board card SHALL carry one muted summary strip of open, blocked and waiting work, derived from the dashboard's attention rules. The strip SHALL pair each count with a small mark; blocked and waiting SHALL appear only when present. The card SHALL NOT carry a progress bar or a second dashboard.

#### Scenario: A board has blocked work

- **WHEN** a board has open work and at least one blocked item
- **THEN** its summary strip names the open and blocked counts with small marks
- **AND** the counts are derived from the board's current work

#### Scenario: A board has no open work

- **WHEN** a board has no open work
- **THEN** its summary strip says **Nothing open**
- **AND** it shows no blocked or waiting count
