## ADDED Requirements

### Requirement: A cell may list exit criteria

A cell SHALL optionally list exit criteria: at most 50, each with an id and a text of at most 2,000
characters. A board template SHALL NOT carry them. A copied flow, a duplicated lane and a
duplicated board SHALL give each criterion an id of its own. Exit criteria SHALL NOT hold or refuse
a move.

#### Scenario: A cell is given criteria

- **WHEN** a person adds two criteria in a cell's lane settings
- **THEN** the cell keeps both criteria after the design is saved and read back
- **AND** the card drawer lists them for a card in that cell

#### Scenario: Criteria beyond the ceiling are dropped

- **WHEN** a cell is written with 60 criteria
- **THEN** the cell keeps its first 50

#### Scenario: A copied cell gets fresh criterion ids

- **WHEN** a cell with criteria is copied by duplicating the lane, copying the flow or duplicating its board
- **THEN** every criterion in the copy has the same text and a new id

### Requirement: A card may tick the exit criteria of its cell

A card SHALL optionally carry ticks on criteria, at most 500, one per criterion, each with the time
and optionally who and a note. A tick SHALL stay on the card when it leaves the cell. The card
drawer SHALL list the criteria of the cell the card sits in on the open board, and no such section
when that cell lists none. A tick SHALL NOT affect status, rollup, WIP or warnings.

#### Scenario: A criterion is ticked and the card moves on

- **WHEN** a person ticks a criterion in the card drawer and moves the card to another cell
- **THEN** the card moves without being held
- **AND** the card keeps the tick

#### Scenario: No criteria, no section

- **WHEN** a card sits in a cell that lists no exit criteria
- **THEN** the card drawer shows no Exit criteria section

#### Scenario: A tick on an unknown criterion is refused

- **WHEN** a card is asked to tick a criterion no cell lists
- **THEN** nothing is written
