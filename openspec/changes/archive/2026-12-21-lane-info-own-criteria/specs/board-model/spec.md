## MODIFIED Requirements

### Requirement: Exit criteria are inherited by child cells

A lane's effective exit criteria SHALL be its own plus every ancestor's, root first with duplicate
ids read once. Child cells SHALL show, tick and enforce inherited criteria on cards, in drawers
and in the drag preview; a parent's edit SHALL update its descendants without copying. Settings
SHALL edit only that lane's own list, a child that only inherits criteria SHALL NOT gain a lane
info control from them, and a tick SHALL stay on the card.

#### Scenario: A parent lane reaches its child cells

- **WHEN** In Progress lists exit criteria and its child cells Dev and Test list none
- **THEN** cards in Dev and Test show those criteria and their drawers name the applying parent
- **AND** a forward move from Dev is refused until the inherited criteria are ticked
- **AND** neither child gains a lane info control from the inherited criteria alone

#### Scenario: Child and parent criteria combine

- **WHEN** a child cell adds its own criterion beneath a parent lane's list
- **THEN** the card shows the parent's criteria first and the child's after them
- **AND** the gate requires both to be ticked

#### Scenario: Editing the parent updates children

- **WHEN** a criterion on a parent lane is changed or removed
- **THEN** its child cells read the change without copying criteria into the children

### Requirement: A cell's info tooltip lists its exit criteria below its policy

A cell header SHALL offer its info control when the cell has its own policy, its own exit
criteria, or both. The tooltip SHALL show **Policy** when an own policy exists and a new **Exit
criteria** section below it listing the cell's own criteria in order when it lists any; a
criteria-only cell SHALL show that section alone. Inherited criteria SHALL NOT add the control or
appear in this tooltip. It SHALL NOT change any card, count, placement, rollup or WIP.

#### Scenario: Policy and exit criteria

- **WHEN** a person opens the info tooltip of a cell with a policy and exit criteria
- **THEN** the policy reads first and the exit criteria appear in a new section below it

#### Scenario: Exit criteria without a policy

- **WHEN** a cell lists exit criteria but has no policy
- **THEN** its info control is offered and the tooltip shows the exit criteria section alone

#### Scenario: Neither policy nor criteria

- **WHEN** a cell has neither an own policy nor own exit criteria, including when it inherits criteria from a parent lane
- **THEN** no info control is drawn in its header

### Requirement: The lane info glyph is easy to spot

Every lane's info control SHALL draw a 15px glyph with a 2.25 stroke while keeping at least a
24px hit target. On an over-limit header the glyph SHALL be full white against the solid rose
ground. It SHALL SHOW the lane's own policy and own exit criteria tooltip and SHALL NOT change
any count, status, rollup or WIP behavior.

#### Scenario: An over-limit lane

- **WHEN** a lane is over its WIP limit and carries a policy or exit criteria
- **THEN** its info glyph is 15px and full white on the rose header
- **AND** its hit target is still at least 24px square

#### Scenario: An ordinary lane

- **WHEN** any lane header shows its info control
- **THEN** the glyph is 15px with the same 2.25 stroke
