## ADDED Requirements

### Requirement: Edit layout offers two controls on every editable lane

An editable lane header in Edit layout SHALL carry exactly two edit controls: **Column
properties** and **Layout options**, shared by the cards flow, the initiatives flow and the
template editor. **Column properties** SHALL open the lane's settings popover; **Layout options**
SHALL open an anchored menu of the lane's structural actions.

#### Scenario: A lane header has two controls

- **WHEN** a person enters Edit layout on a board with cards and initiatives flows
- **THEN** each editable lane header shows only **Column properties** and **Layout options** in its edit control cluster
- **AND** pressing **Column properties** opens the lane settings popover
- **AND** pressing **Layout options** opens the lane's structural menu

#### Scenario: Column properties holds the fields, not removal

- **WHEN** a person opens Column properties on a cards cell
- **THEN** the popover edits its name, WIP limit, kind, policy and exit criteria
- **AND** **Remove lane** is offered in Layout options, not in the popover

#### Scenario: Layout options closes cleanly

- **WHEN** a person presses Escape, presses outside the open Layout options menu, or scrolls the board
- **THEN** the menu closes without changing the design
- **AND** Escape returns focus to the Layout options trigger

### Requirement: Layout options lists the lane's allowed structural actions

**Layout options** SHALL list every structural action the lane allows and no other: split into
columns or rows, add a column or row to a split, flip columns ↔ rows, move, insert a sibling
after, duplicate and remove. A typed top-level column SHALL offer no move, insert, duplicate or
remove item. An unavailable action SHALL stay visibly disabled and name its reason.

#### Scenario: A nested column's layout menu

- **WHEN** a person opens Layout options on a column cell
- **THEN** the menu offers Move left, Move right, Split into columns, Split into rows, Insert column after, Duplicate column and Remove lane
- **AND** when its parent arranges cells as rows those move and sibling items read Move up, Move down, Insert row after and Duplicate row

#### Scenario: A split container's layout menu

- **WHEN** a person opens Layout options on a split lane
- **THEN** it offers Add column (or Add row) and Flip columns ↔ rows

#### Scenario: A typed top-level column's layout menu

- **WHEN** a person opens Layout options on Backlog
- **THEN** it offers Split into columns and Split into rows
- **AND** it offers no Move, Insert, Duplicate or Remove lane item

## MODIFIED Requirements

### Requirement: Removing a lane or cell happens immediately in Edit layout

In Edit layout, **Remove lane** lives in the lane's **Layout options** menu. Pressing
**Remove lane** on a removable cards lane or initiatives cell SHALL remove it at once without a
confirmation dialog. A cards lane holding cards SHALL keep its disabled control; the saved or
cancelled design SHALL otherwise behave as before.

#### Scenario: An empty cards cell is removed

- **WHEN** a person presses **Remove lane** in the cell's Layout options menu in Edit layout
- **THEN** the cell disappears at once and no confirmation dialog opens

#### Scenario: An occupied cards cell is refused

- **WHEN** a person opens Layout options on a cards cell holding cards
- **THEN** **Remove lane** is disabled and says the cell holds cards

#### Scenario: An initiatives cell is removed

- **WHEN** a person presses **Remove lane** in an initiatives cell's Layout options menu in Edit layout
- **THEN** the cell is removed at once, its initiatives moving beside it, with no confirmation dialog
