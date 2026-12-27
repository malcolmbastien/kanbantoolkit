## MODIFIED Requirements

### Requirement: A board card reads its work quietly

A work board card SHALL carry one muted summary strip of open, blocked and waiting work from the
dashboard's attention rules, with blocked and waiting only when present; no open work says
**Nothing open**. Each count pairs with a small mark and no card carries a progress bar or a second
dashboard.

#### Scenario: A board has blocked work

- **WHEN** a work board has open work and at least one blocked item
- **THEN** its summary strip names the open and blocked counts with small marks
- **AND** the counts are derived from the board's current work

#### Scenario: A board has no open work

- **WHEN** a work board has no open work
- **THEN** its summary strip says **Nothing open**
- **AND** it shows no blocked or waiting count

## ADDED Requirements

### Requirement: A portfolio card reads its objectives and health

A portfolio card SHALL read the focused period's objectives and health from the same summary its
board opens on: objective total, then non-zero On track, Watch, At risk and No coverage counts,
each with a small mark; no objectives says **No objectives**. It SHALL show no open, blocked or
waiting counts.

#### Scenario: A portfolio card reads its objectives and health

- **WHEN** a portfolio board has objectives in its focused period
- **THEN** its card shows the objective count and the non-zero On track, Watch, At risk and No coverage counts
- **AND** it shows no open, blocked or waiting card counts
- **AND** those counts match the portfolio board's period health summary when opened

#### Scenario: A portfolio with no objectives

- **WHEN** a portfolio board has no objectives in its focused period
- **THEN** its summary strip says **No objectives**
