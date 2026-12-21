## MODIFIED Requirements

### Requirement: A card cannot move forward out of a cell with an unticked exit criterion

A card SHALL NOT leave a cell with unticked exit criteria unless the move goes backwards to an
earlier stage. A criterion SHALL apply only when the move leaves the lane listing it. Moves within
the same cell or to an earlier stage SHALL remain allowed. Otherwise a refusal SHALL name the
source cell and unticked count with `exit_criteria_open` and `{ laneId, laneName, remaining }`.

#### Scenario: An unticked criterion stops the move

- **WHEN** a card in a cell with two criteria has one ticked and is dragged to a later-stage cell
- **THEN** the card stays in its cell at its place
- **AND** the refusal says the cell has 1 unticked exit criterion

#### Scenario: Moving backwards still works

- **WHEN** a card in a cell with unticked criteria is moved to an earlier-stage cell
- **THEN** the card moves and no exit-criteria refusal is raised

#### Scenario: Repositioning inside the cell still works

- **WHEN** a card in that cell is dropped at another place within the same cell
- **THEN** its position changes and it stays in the cell

#### Scenario: All criteria ticked

- **WHEN** every criterion of the cell is ticked and the card is moved to another cell
- **THEN** it moves and keeps its ticks

#### Scenario: Entering a cell that lists criteria

- **WHEN** a card in a cell with no criteria is moved into a cell that lists criteria
- **THEN** the card moves; only the cell being moved forward out of is checked

## ADDED Requirements

### Requirement: An inherited criterion follows its lane’s boundary

A criterion SHALL gate leaving the lane that lists it, not movement within that lane’s subtree.
Moving a card from one subcolumn to a sibling under the same parent SHALL pass while the parent’s
criteria are unticked; a subcolumn’s own criteria SHALL still refuse the move. Leaving the parent
for another sibling lane or a later stage SHALL refuse while the parent’s criteria are unticked.
The drag preview, move result and notice SHALL use the same set of criteria the move leaves.

#### Scenario: Moving between Dev’s subcolumns

- **WHEN** Dev lists an unticked criterion and a card moves from Dev’s Column 1 to Column 2
- **THEN** the drag preview stays ordinary and the card moves
- **AND** Dev’s criterion remains unticked

#### Scenario: Leaving Dev for a later stage

- **WHEN** that card moves from Dev’s Column 2 to Done while Dev’s criterion is unticked
- **THEN** the drag preview refuses and the drop leaves the card in Column 2
- **AND** the refusal names Column 2 and counts Dev’s unticked criterion

#### Scenario: A subcolumn’s own criterion

- **WHEN** Column 1 also lists its own unticked criterion
- **THEN** moving from Column 1 to Column 2 is refused until that criterion is ticked
