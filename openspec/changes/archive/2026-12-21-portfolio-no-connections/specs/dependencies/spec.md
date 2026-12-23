## ADDED Requirements

### Requirement: A portfolio offers and draws no Connections reading

A portfolio board SHALL NOT offer a **Connections** toggle in its secondary bar, a Connections
item in its handheld Board actions, or a **Connections** button in its item drawer. It SHALL NOT
draw hierarchy or dependency connection strings over its strategy map, even when rendered
initiatives carry links.

#### Scenario: Opening a portfolio board

- **WHEN** a person opens a portfolio board
- **THEN** no Connections control is offered in the bar or handheld actions
- **AND** no connection strings are drawn between initiatives

#### Scenario: Opening an initiative from a portfolio

- **WHEN** a person opens a mapped initiative's drawer from a portfolio board
- **THEN** its header offers no Connections button
