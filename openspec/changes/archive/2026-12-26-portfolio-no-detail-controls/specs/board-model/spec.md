## MODIFIED Requirements

### Requirement: Coordination boards use the team board secondary-bar order

On a wide window, a program board's secondary bar SHALL follow the team order: Detail and
Connections first, then design actions, with **Save** and **Cancel** replacing them in edit mode.
Where offered, **Edit objectives** precedes **Board settings**. A portfolio board SHALL omit Detail
and Connections, ordering **Edit objectives** where offered then **Board settings**. Permissions
and offers SHALL NOT change.

#### Scenario: A program board

- **WHEN** a person opens a program board on a wide window
- **THEN** Detail and Connections precede Edit layout
- **AND** Edit layout precedes Board settings

#### Scenario: A portfolio board

- **WHEN** a person opens a portfolio board on a wide window
- **THEN** no Connections control is drawn
- **AND** no Detail control is drawn
- **AND** Edit objectives precedes Board settings

#### Scenario: Entering edit mode

- **WHEN** a person enters Edit layout on a program board
- **THEN** Save and Cancel stand where the design actions sit, after the reading controls

### Requirement: The board secondary bar never wraps

The board's secondary bar SHALL stay on one row when a side drawer or a narrow board reduces its
width. When full controls do not fit, a board with a **Detail** dial SHALL show it as the compact
named button and fall back reading and design controls to icons with their tooltips and accessible
names. Create buttons SHALL keep their words, and every action SHALL remain in the bar and
reachable. Program, portfolio and short-wide bars SHALL follow the same one-row rule.

#### Scenario: Opening the card drawer

- **WHEN** a person opens a card on a wide board and the drawer narrows the board
- **THEN** the secondary bar keeps the same single-row height
- **AND** its controls stay on one line without wrapping

#### Scenario: A narrower board

- **WHEN** the board is too narrow for the full labelled controls
- **THEN** Detail becomes its compact button and the reading and design controls show icons
- **AND** each icon keeps the tooltip and accessible name of its action
- **AND** New card and New initiative still show their words

#### Scenario: A program or portfolio bar

- **WHEN** a drawer narrows a program or portfolio board
- **THEN** its secondary bar also stays on one row with the actions that board permits
- **AND** the portfolio bar draws no Detail control
