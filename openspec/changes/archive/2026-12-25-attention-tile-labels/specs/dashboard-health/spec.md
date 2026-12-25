## ADDED Requirements

### Requirement: Attention tile labels stay on one line

In the dashboard's Needs attention band, every signal tile label SHALL stay on one line within its
tile, including **Late sub-task** at the nine-column width, so all counts align on the same row.
The narrow three-per-row layout SHALL keep equal tile widths.

#### Scenario: Nine tiles on one row

- **WHEN** a dashboard renders the Needs attention band at its nine-column width
- **THEN** every tile label, including **Late sub-task**, fits on one line inside its tile
- **AND** every tile count sits at the same vertical position
