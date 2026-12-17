## ADDED Requirements

### Requirement: The external-dependencies workflow carries a fixed dependency mark

The **Dependencies from other boards** workflow header SHALL show a fixed chain-link mark in amber
instead of the coloured dot used by customizable board flows. The mark SHALL NOT be customizable:
no colour or icon picker SHALL be offered for this workflow, in or out of **Edit layout**, and its
mark SHALL NOT be read from a workspace flow. It SHALL change no placement, count, filter, rollup or
metric.

#### Scenario: A fixed dependency mark

- **WHEN** a board renders the **Dependencies from other boards** workflow
- **THEN** its header shows a chain-link glyph rather than a dot
- **AND** the glyph carries no board-flow colour or curated icon setting

#### Scenario: Not customizable in Edit layout

- **WHEN** a person enters **Edit layout**
- **THEN** board flow headers offer colour and icon pickers
- **AND** the boundary header offers no colour or icon picker and keeps its fixed mark
