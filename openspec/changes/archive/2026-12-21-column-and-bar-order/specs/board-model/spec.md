## ADDED Requirements

### Requirement: Top-level column names step up from sub-columns

A top-level column name SHALL use the meta type step in capitals. A sub-column name SHALL stay at
the micro type step in normal case. A workflow header SHALL use the meta type step, matching the
top-level column names.

#### Scenario: A top-level column and its sub-column

- **WHEN** a card sits in the Dev sub-column under In Progress
- **THEN** In Progress is drawn in capitals at the meta size
- **AND** Dev is drawn in normal case at the smaller micro size

#### Scenario: Workflow headers match columns

- **WHEN** the Cards workflow header and the Backlog column header are visible together
- **THEN** both use the meta font size

### Requirement: Coordination boards use the team board secondary-bar order

On a wide window, a program or portfolio board's secondary bar SHALL order its controls like a
team board: Detail and Connections first, then its design actions at the right, with **Save** and
**Cancel** replacing those design actions during edit mode. Where offered, **Edit objectives**
SHALL sit before **Board settings**. Permissions and the controls a board offers SHALL NOT
change.

#### Scenario: A program board

- **WHEN** a person opens a program board on a wide window
- **THEN** Detail and Connections precede Edit layout
- **AND** Edit layout precedes Board settings

#### Scenario: A portfolio board

- **WHEN** a person opens a portfolio board on a wide window
- **THEN** Detail and Connections precede Edit objectives
- **AND** Edit objectives precedes Board settings

#### Scenario: Entering edit mode

- **WHEN** a person enters Edit layout on a program board
- **THEN** Save and Cancel stand where the design actions sit, after the reading controls
