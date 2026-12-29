# dashboard-health Specification

## ADDED Requirements

### Requirement: A team dashboard's Time in column reads Discovery and card flows

A team board's **Time in column** SHALL list its own Discovery flow and each cards flow, one group
per flow, with exactly one cell per top-level column filling the row. Each cell SHALL show live
count, oldest age and median age, calling discovery work **options** and delivery work **cards**.
The Discovery group SHALL summarise open options, ready-to-commit options and the oldest option.
Initiatives, Needs attention, health and delivery rollups SHALL stay delivery-only.

#### Scenario: Three columns fill the row

- **WHEN** a team board renders a cards flow with Committed, In Progress and Done columns
- **THEN** the three cells fill the row with no empty filler cell
- **AND** each cell shows its card count, oldest age and median age

#### Scenario: Discovery is read beside delivery

- **WHEN** a team board's dashboard renders Time in column
- **THEN** a Discovery group lists Ideas, Explore and Ready to commit with option counts and ages
- **AND** the group summarises open options, options ready to commit and the oldest option
- **AND** the Initiatives table, Needs attention and health do not count discovery options as delivery work
