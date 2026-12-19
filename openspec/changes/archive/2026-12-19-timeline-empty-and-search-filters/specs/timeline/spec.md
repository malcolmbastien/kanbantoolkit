## ADDED Requirements

### Requirement: An empty timeline reads above the chart grid

When a timeline has initiatives but no dated work, its empty-state message SHALL be painted above
the day grid and weekend shading so the words remain whole and legible on the current-month axis.

#### Scenario: No dated work

- **WHEN** every initiative on the board has neither a target date nor a due date
- **THEN** the current-month axis draws with no bars and shows the empty message
- **AND** the message sits above the weekend columns and grid lines rather than behind them
