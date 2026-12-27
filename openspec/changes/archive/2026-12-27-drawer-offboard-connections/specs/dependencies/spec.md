## ADDED Requirements

### Requirement: Connections draw between every card the surface renders

The Connections lens SHALL draw hierarchy and dependency edges whose two endpoints are rendered
anywhere on the current board surface, including cards from linked workflows on a program board
and the dependency boundary band. Rendering another board's card on a program board SHALL NOT
place it on that board; the string is the same graph read over the cards on screen.

#### Scenario: Cross-board connections on a program board

- **WHEN** a program board renders its own initiative and a connected initiative in a linked workflow band
- **THEN** the Connections lens draws the edge between them
- **AND** the two cards connect across boards without adding a placement on the program board

#### Scenario: An endpoint is not rendered

- **WHEN** one endpoint is hidden by a folded band or flow, a filter or an archive state
- **THEN** no string is drawn for that edge in this reading
