## REMOVED Requirements

### Requirement: Every flow has four fixed stages

**Reason**: Stages now depend on the flow family: discovery flows carry the three discovery stages and delivery flows carry the three delivery stages.

**Migration**: A board's stored discovery flow and delivery flows take their family's fixed stages; existing uncommitted Backlog work moves into the board's discovery flow as described by the change.

## ADDED Requirements

### Requirement: Every flow has its family's fixed stages

Every Team or Program board SHALL have one discovery flow with the three fixed stages Ideas, Explore and Ready to commit, and delivery flows with the three fixed stages Committed, In progress and Done. A split SHALL refine a stage into cells without adding another top-level stage; top-level stages cannot be added or removed.

#### Scenario: A delivery stage is split

- **WHEN** a team splits In progress into Dev and Test
- **THEN** both cells still read as In progress
- **AND** the board still has one In progress column

#### Scenario: The top-level stages cannot be added or removed

- **WHEN** a person edits a board's flows
- **THEN** each flow keeps its family's fixed stage columns
- **AND** refinement happens by splitting a column

#### Scenario: Backlog is not a delivery stage

- **WHEN** a person reads a board's delivery flows
- **THEN** they show Committed, In progress and Done
- **AND** no delivery flow has a Backlog stage

## MODIFIED Requirements

### Requirement: A card is one item with one placement per board

A card SHALL keep its identity, history and relationships when it moves. Its board and cell SHALL be a placement, not a copy of the item.

#### Scenario: A card moves between cells

- **WHEN** a card moves from Committed to Dev
- **THEN** it is the same card with the same id and history
- **AND** its placement now names the Dev cell

#### Scenario: A card is on two boards

- **WHEN** the same card is placed on two boards
- **THEN** each board has its own placement
- **AND** editing the card on one board is visible on the other

### Requirement: A cards-flow lane may be Queue or Active

A cards-flow lane SHALL be **Queue** or **Active**. With no mark on it or any ancestor it SHALL
take its stage default: **Queue** in Committed, **Active** in In progress and Done. The kind is set
in lane settings, inherited from the nearest marked ancestor, and recorded on each move; it is a
label only (no move held, status, rollup, WIP or filter affected). Template lanes carry the same
mark onto boards made from them and back on save.

#### Scenario: A queue, marked

- **WHEN** a team marks its Ready lane Queue in the lane settings
- **THEN** the lane header shows the queue mark
- **AND** cards moved into it are recorded as landing in a queue lane

#### Scenario: Backlog and Not Started default Queue

- **WHEN** a cards lane in Committed carries no kind of its own or from an ancestor
- **THEN** it reads Queue and its header shows the queue mark

#### Scenario: Unmarked reads Active

- **WHEN** an unmarked cards lane sits in In progress or Done
- **THEN** it reads Active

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
