## ADDED Requirements

### Requirement: The board secondary bar never wraps

The board's secondary bar SHALL stay on one row when a side drawer or a narrow board reduces its
width. When the full controls do not fit, the **Detail** dial SHALL become the compact named
button, and reading and design controls SHALL fall back to icons while keeping their tooltips and
accessible names. The create buttons SHALL keep their visible words, and every action SHALL remain
in the bar and reachable. Program, portfolio and short-wide secondary bars SHALL follow the same
one-row rule.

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
