## MODIFIED Requirements

### Requirement: Timeline reading can be copied and exported

**Copy link** SHALL copy the canonical complete timeline address (board, view, scale, grouping, sort, filters including type, kind and tag, columns, dependency layer, critical path and colour lens) to the clipboard. **Export CSV** SHALL download a read-only CSV of the filtered visible rows using the chosen label columns, escaping commas, quotes and line breaks, without changing the workspace or reading.

#### Scenario: Exporting the filtered view

- **WHEN** a person filters the timeline and chooses Export CSV
- **THEN** a CSV downloads with the selected columns and matching rows, and the plan is unchanged

#### Scenario: Sharing the reading

- **WHEN** a person copies the link and opens it elsewhere
- **THEN** the scale, filters, columns and lenses return
