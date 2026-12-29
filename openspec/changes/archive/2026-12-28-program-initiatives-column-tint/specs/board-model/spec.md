# board-model Specification

## REMOVED Requirements

### Requirement: A team board's initiatives workflow columns wear a slightly darker tint

**Reason**: The deeper initiatives column tint applies to program boards too, including their own
initiatives workflow and linked initiatives bands.

**Migration**: No data change. The same column tint now covers every Team or Program board
initiatives workflow.

## ADDED Requirements

### Requirement: Initiatives workflow columns wear a slightly darker tint

On a Team or Program board, the top-level columns of every initiatives workflow SHALL wear a
slightly darker stage tint on header and background than the same stage columns in cards flows, in
both themes. This covers a program board's own initiatives flow and linked initiatives bands. The
workflow header shelf SHALL stay neutral; counts, controls, placements, filters, rollups and
metrics SHALL be unchanged.

#### Scenario: In Progress columns read apart

- **WHEN** a team board renders its initiatives flow above a cards flow
- **THEN** the initiatives In Progress column header and background are darker than the cards In Progress column header and background
- **AND** both workflow headers keep the neutral shelf

#### Scenario: A program board's initiative row

- **WHEN** a program board renders its own and linked initiatives workflows
- **THEN** their top-level columns wear the same deeper stage header and background tint

#### Scenario: Dark theme keeps the separation

- **WHEN** the dark theme is drawn
- **THEN** the initiatives column header and background still read darker than the cards column
- **AND** the column name, count and controls remain readable
