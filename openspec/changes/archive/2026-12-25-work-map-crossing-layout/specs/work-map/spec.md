## ADDED Requirements

### Requirement: The Work map reduces crossings and routes edges around cards

The Work map Map layout SHALL refine node positions deterministically to prevent card overlaps and
reduce edge crossings and edges passing behind unrelated cards. Each edge SHALL choose a curve
that avoids unrelated cards where one exists. The same graph SHALL still produce the same bounded
layout.

#### Scenario: A readable clustered layout

- **WHEN** a Work map graph is laid out
- **THEN** no two node cards overlap
- **AND** edges are refined and routed to avoid crossing one another and passing behind unrelated
  cards where the graph allows
- **AND** the layout and edge paths repeat identically for the same graph
