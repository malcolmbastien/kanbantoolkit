## MODIFIED Requirements

### Requirement: A cell may list exit criteria

A cell SHALL optionally list exit criteria: at most 50, each with an id and a text of at most 2,000
characters. A board template SHALL NOT carry them. A copied flow, a duplicated lane and a
duplicated board SHALL give each criterion an id of its own.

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

- **WHEN** a person ticks every criterion in the card drawer and moves the card to another cell
- **THEN** the card moves without being held
- **AND** the card keeps the ticks

#### Scenario: No criteria, no section

- **WHEN** a card sits in a cell that lists no exit criteria
- **THEN** the card drawer shows no Exit criteria section

#### Scenario: A tick on an unknown criterion is refused

- **WHEN** a card is asked to tick a criterion no cell lists
- **THEN** nothing is written

## ADDED Requirements

### Requirement: A card cannot leave a cell with an unticked exit criterion

A card SHALL NOT move out of a cell while any of that cell's exit criteria is unticked. Moving the
card within the same cell SHALL remain allowed. A cell with no exit criteria, and a card with all of
them ticked, SHALL NOT refuse the move. A refusal SHALL name the cell and the unticked count and
carry code `exit_criteria_open` with details `{ laneId, laneName, remaining }`.

#### Scenario: An unticked criterion stops the move

- **WHEN** a card in a cell with two criteria has one ticked and is dragged to another cell
- **THEN** the card stays in its cell at its place
- **AND** the refusal says the cell has 1 unticked exit criterion

#### Scenario: Repositioning inside the cell still works

- **WHEN** a card in that cell is dropped at another place within the same cell
- **THEN** its position changes and it stays in the cell

#### Scenario: All criteria ticked

- **WHEN** every criterion of the cell is ticked and the card is moved to another cell
- **THEN** it moves and keeps its ticks

#### Scenario: Entering a cell that lists criteria

- **WHEN** a card in a cell with no criteria is moved into a cell that lists criteria
- **THEN** the card moves; only the cell being left is checked

### Requirement: Exit-criteria refusals are uniform and cannot be waived

Every move path — drag, the card menu, the panel's Column control, bulk move, command palette,
`/api/v1` and MCP — SHALL refuse in the same words, before the WIP policy. A WIP reason SHALL NOT
waive the gate. The app SHALL announce the refusal as it does a blocked WIP move, and a tick SHALL
stay on the card after it leaves.

#### Scenario: The API refuses in the domain's words

- **WHEN** a token moves a card whose current cell has an unticked criterion
- **THEN** the answer is `422` with error code `exit_criteria_open` and details naming the cell and `remaining`

#### Scenario: A WIP reason does not waive it

- **WHEN** the destination is full under `justify` and the card's cell has an unticked criterion
- **THEN** the move is refused for its exit criteria before a reason is asked

#### Scenario: A bulk move is refused whole

- **WHEN** a group includes a card whose cell has an unticked criterion
- **THEN** no card in the group moves and the refusal says why

