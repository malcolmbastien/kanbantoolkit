## MODIFIED Requirements

### Requirement: Coordination boards use the team board secondary-bar order

On a wide window, a program board's secondary bar SHALL follow the team order: Detail and
Connections first, then design actions, with **Save** and **Cancel** replacing them in edit mode.
Where offered, **Edit objectives** precedes **Board settings**. A portfolio board SHALL order
Detail, **Edit objectives** where offered and **Board settings**. Permissions and offers SHALL
NOT change.

#### Scenario: A program board

- **WHEN** a person opens a program board on a wide window
- **THEN** Detail and Connections precede Edit layout
- **AND** Edit layout precedes Board settings

#### Scenario: A portfolio board

- **WHEN** a person opens a portfolio board on a wide window
- **THEN** no Connections control is drawn
- **AND** Detail precedes Edit objectives
- **AND** Edit objectives precedes Board settings

#### Scenario: Entering edit mode

- **WHEN** a person enters Edit layout on a program board
- **THEN** Save and Cancel stand where the design actions sit, after the reading controls
