# board-model Specification

## REMOVED Requirements

### Requirement: A team board's initiatives workflow wears a slightly darker header

**Reason**: A darker workflow shelf blends into the board background instead of separating the
initiatives workflow from its cards flows.

**Migration**: No data change. The workflow header returns to the neutral shared shelf, while the
initiatives flow's top-level columns carry the deeper stage tint.

## ADDED Requirements

### Requirement: A team board's initiatives workflow columns wear a slightly darker tint

On a Team board, the top-level columns of its own initiatives workflow SHALL wear a slightly
darker stage tint on both header and background than the same stage columns in its cards flows, in
both themes. The workflow header shelf SHALL stay neutral. Names, counts, fold controls, marks,
edit controls, placements, filters, rollups and metrics SHALL be unchanged.

#### Scenario: In Progress columns read apart

- **WHEN** a team board renders its initiatives flow above a cards flow
- **THEN** the initiatives In Progress column header and background are darker than the cards In Progress column header and background
- **AND** both workflow headers keep the neutral shelf

#### Scenario: Dark theme keeps the separation

- **WHEN** the dark theme is drawn
- **THEN** the initiatives column header and background still read darker than the cards column
- **AND** the column name, count and controls remain readable
