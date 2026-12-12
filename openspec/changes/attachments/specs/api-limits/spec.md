## MODIFIED Requirements

### Requirement: Ceilings belong to the kind of write

An ordinary API write SHALL be limited to 2 MB. A whole-workspace document — import (through the app or through `POST /api/v1/workspace`), board structure or vocabulary — SHALL be limited to 16 MB. A backup restore SHALL be limited to 64 MB. The error
report endpoint SHALL be limited to 8 KB. The unauthenticated auth and invite doors SHALL be limited
to 64 KB.

#### Scenario: An ordinary card write

- **WHEN** a card write carries more than 2 MB
- **THEN** it answers 413

#### Scenario: A workspace import past the ordinary ceiling

- **WHEN** an import carries 3 MB
- **THEN** it passes the ceiling and reaches the route's own checks

#### Scenario: An import over the API past the ordinary ceiling

- **WHEN** `POST /api/v1/workspace` carries 3 MB
- **THEN** it passes the ceiling and reaches the route's own checks

#### Scenario: An error report

- **WHEN** a report carries more than 8 KB
- **THEN** it answers 413
