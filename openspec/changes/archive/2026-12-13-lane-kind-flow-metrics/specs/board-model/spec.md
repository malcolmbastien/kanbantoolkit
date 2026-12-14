## ADDED Requirements

### Requirement: A cards-flow lane may be Queue or Active

A cards-flow lane SHALL be **Queue** (work waits there) or **Active** (work is done there); no kind set SHALL read as Active. The kind SHALL be set in the lane settings and inherited by splits and additions; effective kind SHALL be the nearest marked ancestor's. It SHALL be a label only — no move held, no status, rollup, WIP or filter affected — and SHALL be recorded on each move into the lane.

#### Scenario: A queue, marked

- **WHEN** a team marks its Ready lane Queue in the lane settings
- **THEN** the lane header shows the queue mark
- **AND** cards moved into it are recorded as landing in a queue lane

#### Scenario: Unmarked reads Active

- **WHEN** a lane carries no kind
- **THEN** it reads as Active everywhere the kind is read

#### Scenario: A split inherits

- **WHEN** a Queue lane is split
- **THEN** each cell it becomes reads as Queue until marked otherwise

#### Scenario: No kind on the initiatives flow

- **WHEN** a person opens the lane settings of an initiatives-flow lane
- **THEN** no kind option is offered there
