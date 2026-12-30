## MODIFIED Requirements

### Requirement: Initiatives workflow columns wear a slightly darker tint

A board's own initiatives workflow SHALL wear a slightly darker stage tint on header and background than the cards flows, in both themes. On a program board, its linked workflows — linked initiatives and linked cards alike — SHALL keep the lighter cards-flow stage columns. The own workflow header shelf stays neutral; counts, controls, placements, filters, rollups and metrics SHALL be unchanged.

#### Scenario: In Progress columns read apart

- **WHEN** a team board renders its initiatives flow above a cards flow
- **THEN** the initiatives In Progress column header and background are darker than the cards In Progress column header and background
- **AND** both workflow headers keep the neutral shelf

#### Scenario: A program board's initiative row

- **WHEN** a program board renders its own and linked initiatives workflows
- **THEN** its own initiatives columns wear the deeper stage header and background tint
- **AND** linked initiatives and linked cards bands use the lighter cards-flow columns

#### Scenario: Dark theme keeps the separation

- **WHEN** the dark theme is drawn
- **THEN** the own initiatives column header and background still read darker than the cards column
- **AND** the column name, count and controls remain readable

## ADDED Requirements

### Requirement: A program board's own initiatives workflow is the primary band

On a program board, the board's own **Initiatives workflow** SHALL be the primary band with a sky-tinted shell and header, larger sticky heading and existing description. **Linked workflows** SHALL sit below under a quiet uppercase heading and count inside an inset slate group; each linked band, initiatives or cards, SHALL use a compact non-sticky neutral shelf with its board/workflow name, **Open board** and Edit-layout unlink actions, and the lighter cards-flow stage columns.

#### Scenario: Reading a program board

- **WHEN** a person opens a program board with linked workflows
- **THEN** its own Initiatives workflow leads with the sky-tinted primary shell and larger sticky heading
- **AND** Linked workflows sits below under the quiet uppercase heading with its workflow count

#### Scenario: Linked initiatives and cards bands

- **WHEN** the program links an initiatives workflow and a cards workflow
- **THEN** both linked bands use compact, non-sticky neutral shelves and the lighter cards-flow column tints
- **AND** each still names its board and workflow and keeps Open board
