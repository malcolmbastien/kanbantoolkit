## MODIFIED Requirements

### Requirement: Mini columns share the window width evenly

At Mini on a wide window, the four top-level stage columns of cards flows and the initiatives flow
SHALL divide the board width equally and line up. The dependency workflow SHALL omit Done and
divide the same width equally among its three live stages. Every column SHALL keep its full header
name, count and controls, at least the 112 px Mini leaf floor, with tiles wrapping inside; a long
header widens its column and the flow scrolls sideways.

#### Scenario: A wide window at Mini

- **WHEN** a person switches a board to Mini on a wide window
- **THEN** the cards and initiatives flows show four top-level stage columns sharing one width and left edges
- **AND** the dependency workflow shows its three live stages sharing one width
- **AND** every column name is shown in full
- **AND** the tiles wrap inside their column

#### Scenario: A long column name at Mini

- **WHEN** a column's name is longer than its equal share
- **THEN** that column widens to show the whole name
- **AND** the flow scrolls sideways instead of clipping the name

#### Scenario: Mini on a handheld screen

- **WHEN** a person switches to Mini on a handheld screen
- **THEN** the flow's columns still show side by side at a shared overview width
