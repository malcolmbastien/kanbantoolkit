## ADDED Requirements

### Requirement: Mini columns on a wide window take only the width their headers need

At Mini detail on a wide window, a flow column in the cards flows, initiatives flow or dependency
workflow SHALL take only the width its header needs, keeping the column's name shown in full with
its count and controls. Its Mini tiles SHALL wrap inside that width, and the column SHALL NOT
stretch to fill the window or use the card-reading minimum width of other detail levels.

#### Scenario: A wide window at Mini

- **WHEN** a person switches a board to Mini on a wide window
- **THEN** each cards, initiatives and dependency column is only as wide as its header needs
- **AND** every column name is shown in full
- **AND** the tiles wrap inside their narrow column instead of the flow stretching across the window

#### Scenario: A long column name at Mini

- **WHEN** a column's name is too long for its neighbours' compact widths
- **THEN** that column widens to show the whole name
- **AND** a flow wider than its window scrolls sideways instead of clipping the name

#### Scenario: Mini on a handheld screen

- **WHEN** a person switches to Mini on a handheld screen
- **THEN** the flow's columns still show side by side at a shared overview width
