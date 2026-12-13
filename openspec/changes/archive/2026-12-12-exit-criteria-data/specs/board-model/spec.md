## ADDED Requirements

### Requirement: A cell may carry a kind and exit criteria

A cell SHALL optionally be marked as a `queue` or an `activity`, and SHALL optionally list exit
criteria: at most 50, each with an id and a text of at most 2,000 characters. A kind that is neither
SHALL NOT be stored. A board template SHALL NOT carry either, and a copied flow SHALL give each
criterion an id of its own. Neither SHALL hold or refuse a move.

#### Scenario: A cell is marked and given criteria

- **WHEN** a person marks a cell as a queue and adds two criteria in its settings
- **THEN** the cell header shows the queue mark
- **AND** the cell keeps the kind and both criteria after the design is saved and read back

### Requirement: A card may tick the exit criteria of its cell

A card SHALL optionally carry ticks on criteria, at most 500, one per criterion, each with the time
and optionally who and a note. A tick SHALL stay on the card when it leaves the cell. The card
drawer SHALL list the criteria of the cell the card sits in on the open board, and no such section
when that cell lists none. A tick SHALL NOT affect status, rollup, WIP or warnings.

#### Scenario: A criterion is ticked and the card moves on

- **WHEN** a person ticks a criterion in the card drawer and moves the card to another cell
- **THEN** the card moves without being held
- **AND** the card keeps the tick

#### Scenario: A kind that is not a kind

- **WHEN** a cell is written with the kind `pause` and 60 criteria
- **THEN** the cell is stored without a kind and with its first 50 criteria

#### Scenario: A copied flow

- **WHEN** a cards flow is copied
- **THEN** every criterion in the copy has the same text and a new id
