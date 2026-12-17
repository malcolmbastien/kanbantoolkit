## ADDED Requirements

### Requirement: Removing a lane or cell happens immediately in Edit layout

In Edit layout, pressing **Remove lane** on a removable cards lane or initiatives cell SHALL remove
it at once without a confirmation dialog. A cards lane holding cards SHALL keep its disabled
control; the saved or cancelled design SHALL otherwise behave as before.

#### Scenario: An empty cards cell is removed

- **WHEN** a person presses **Remove lane** on an empty cards cell in Edit layout
- **THEN** the cell disappears at once and no confirmation dialog opens

#### Scenario: An occupied cards cell is refused

- **WHEN** a person opens settings on a cards cell holding cards
- **THEN** **Remove lane** is disabled and says the cell holds cards

#### Scenario: An initiatives cell is removed

- **WHEN** a person presses **Remove lane** on an initiatives cell in Edit layout
- **THEN** the cell is removed at once, its initiatives moving beside it, with no confirmation dialog

## MODIFIED Requirements

### Requirement: A cards-flow lane may be Queue or Active

A cards-flow lane SHALL be **Queue** or **Active**. With no mark on it or any ancestor it SHALL
take its stage default: **Queue** in Backlog and Not Started, **Active** in In Progress and Done.
The kind is set in lane settings, inherited from the nearest marked ancestor, and recorded on each
move; it is a label only (no move held, status, rollup, WIP or filter affected). Template lanes
carry the same mark onto boards made from them and back on save.

#### Scenario: A queue, marked

- **WHEN** a team marks its Ready lane Queue in the lane settings
- **THEN** the lane header shows the queue mark
- **AND** cards moved into it are recorded as landing in a queue lane

#### Scenario: Backlog and Not Started default Queue

- **WHEN** a cards lane in Backlog or Not Started carries no kind of its own or from an ancestor
- **THEN** it reads Queue and its header shows the queue mark

#### Scenario: Unmarked reads Active

- **WHEN** an unmarked cards lane sits in In Progress or Done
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

## ADDED Requirements

### Requirement: Exit criteria are inherited by child cells

A lane's effective exit criteria SHALL be its own plus every ancestor's, root first with duplicate
ids read once. Child cells SHALL show, tick and enforce inherited criteria on cards, in drawers,
in lane info and in the drag preview; a parent's edit SHALL update its descendants without copying.
Settings SHALL edit only that lane's own list, and a tick SHALL stay on the card.

#### Scenario: A parent lane reaches its child cells

- **WHEN** In Progress lists exit criteria and its child cells Dev and Test list none
- **THEN** cards in Dev and Test show those criteria and their lane info names them
- **AND** a forward move from Dev is refused until the inherited criteria are ticked

#### Scenario: Child and parent criteria combine

- **WHEN** a child cell adds its own criterion beneath a parent lane's list
- **THEN** the card shows the parent's criteria first and the child's after them
- **AND** the gate requires both to be ticked

#### Scenario: Editing the parent updates children

- **WHEN** a criterion on a parent lane is changed or removed
- **THEN** its child cells read the change without copying criteria into the children
