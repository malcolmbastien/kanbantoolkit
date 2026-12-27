## ADDED Requirements

### Requirement: Program board settings omit WIP limit enforcement

Board settings on a program board SHALL NOT draw the **WIP limit enforcement** control on
**General**. The program board's template, title, description and **Boards** tab SHALL remain.
Team boards SHALL keep the control. Setting a WIP policy on a non-team board SHALL be refused,
because a program board's linked cards bands follow their owning board's policy.

#### Scenario: Opening Board settings on a program board

- **WHEN** a person opens Board settings on a program board
- **THEN** the General tab holds the title, description and template
- **AND** no WIP limit enforcement select is drawn
- **AND** the Boards tab still lists linked workflows

#### Scenario: A team board keeps its WIP policy control

- **WHEN** a person opens Board settings on a team board
- **THEN** the General tab offers **WIP limit enforcement**
- **AND** the store accepts a policy change for the team board

#### Scenario: A program board refuses a WIP policy write

- **WHEN** the store is asked to set WIP enforcement on a program board
- **THEN** the board keeps its previous value
