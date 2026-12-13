# board-model Specification

## Purpose

Defines the fixed shape every board's work is read through: typed stages, flows, placements and rollups.

## Requirements

### Requirement: Every flow has four fixed stages

A board SHALL have exactly one top-level column for each of Backlog, Not Started, In Progress and Done in every flow. A split SHALL refine a stage into cells without adding another stage.

#### Scenario: A stage is split

- **WHEN** a team splits In Progress into Dev and Test
- **THEN** both cells still read as In Progress
- **AND** the board still has one In Progress section

#### Scenario: The top-level stages cannot be added or removed

- **WHEN** a person edits a board's flows
- **THEN** the four stage columns remain fixed
- **AND** refinement happens by splitting a column

### Requirement: A card is one item with one placement per board

A card SHALL keep its identity, history and relationships when it moves. Its board and cell SHALL be a placement, not a copy of the item.

#### Scenario: A card moves between cells

- **WHEN** a card moves from Backlog to Dev
- **THEN** it is the same card with the same id and history
- **AND** its placement now names the Dev cell

#### Scenario: A card is on two boards

- **WHEN** the same card is placed on two boards
- **THEN** each board has its own placement
- **AND** editing the card on one board is visible on the other

### Requirement: An initiative's section is derived from its work

An initiative's status and section SHALL be derived from the rollup of the leaves below it. They SHALL NOT be fields a person enters.

#### Scenario: The work below moves

- **WHEN** every leaf below an initiative reaches Done
- **THEN** the initiative reads as Done without a status edit

#### Scenario: The work is partly under way

- **WHEN** one leaf below an initiative is In Progress and another is Backlog
- **THEN** the initiative reads as In Progress
- **AND** the Backlog leaf still counts in the rollup's size

### Requirement: An initiative has no estimate of its own

An initiative's size SHALL be the sum of the sizes of the items below it. An estimate SHALL NOT be accepted on the initiative itself.

#### Scenario: An initiative is given an estimate

- **WHEN** a caller tries to write an estimate on an initiative
- **THEN** the field is refused
- **AND** a card's own estimate remains available

### Requirement: A card may carry a colour and related cards

A card SHALL optionally carry one colour of six lower-case hexadecimal digits and a list of other
cards it is related to (at most 200). A colour that is not six hexadecimal digits SHALL NOT be
stored. A card SHALL NOT be related to itself and SHALL NOT list the same card twice. A relation
SHALL read the same from both cards even when it is stored on one, and removing it SHALL remove it
from both. Neither value SHALL affect status, rollup, WIP, dependencies or warnings.

#### Scenario: A card is coloured and related

- **WHEN** a person sets a colour and relates the card to another card
- **THEN** the card keeps both after it is saved and read back
- **AND** the card face shows the colour as a strip down its left edge
- **AND** the other card lists this card under Related

#### Scenario: A relation is removed from the other side

- **WHEN** a person removes the relation from the card that does not store it
- **THEN** neither card lists the other

#### Scenario: A colour that is not a colour

- **WHEN** a card is written with the colour `rot` or `#e53935`
- **THEN** the card is stored without a colour

#### Scenario: An imported colour outside the presets

- **WHEN** a card carries a colour that is not among the eight presets
- **THEN** the card face and the drawer show it
- **AND** choosing nothing else leaves it in place

### Requirement: A checklist point may name a person, a day and a time

A checklist point SHALL optionally carry the person it is for, the day it is due and the time it was
ticked. A point SHALL remain part of its card: it has no placement, never counts as WIP and never
affects a rollup. A due day that is not a calendar-formatted day (`YYYY-MM-DD`) SHALL NOT be stored.

#### Scenario: A point is handed to someone

- **WHEN** a person sets an assignee and a due day on a checklist point
- **THEN** the card keeps both after it is saved and read back
- **AND** the drawer shows the person's initials and the day beside the point

#### Scenario: A point is ticked and unticked

- **WHEN** a person ticks a point
- **THEN** the point records the time it was ticked
- **AND** unticking it removes that time

#### Scenario: A due day that is not a day

- **WHEN** a card is written with a point whose due day is `morgen`
- **THEN** the point is stored without a due day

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
