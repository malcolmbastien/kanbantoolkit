## MODIFIED Requirements

### Requirement: A cards-flow lane may be Queue or Active

A cards-flow lane SHALL be **Queue** or **Active**; no kind set SHALL read as Active. The kind is set in lane settings, inherited dynamically from the nearest marked ancestor, and recorded on each move into the lane; it is a label only (no move held, no status, rollup, WIP or filter affected). Template lanes carry the same mark (cards flows only), onto boards made from them and back on save.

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

#### Scenario: Parent and child, each marked

- **WHEN** a parent lane is Queue and one cell beneath it is marked Active
- **THEN** that cell reads Active and its unmarked siblings read Queue
- **AND** re-marking the parent re-reads on every unmarked descendant

#### Scenario: A template's queues arrive with the board

- **WHEN** a board is made from a template whose lane is marked Queue
- **THEN** the new board's lane is marked Queue in its header
- **AND** saving that board as a template keeps the mark

#### Scenario: No kind on the initiatives flow

- **WHEN** a person opens the lane settings of an initiatives-flow lane
- **THEN** no kind option is offered there
