## MODIFIED Requirements

### Requirement: The Planning reading lives in the URL

Planning SHALL offer a window of 6, 12 or 24 four-week periods or all recorded history capped at 26
periods, and an initiative-category filter when the board defines categories. The window and
category SHALL be in the URL and restored on reload, and an unknown category SHALL fall back to
every category.

#### Scenario: Category filter

- **WHEN** a board with initiative categories selects Workstream
- **THEN** the history, open list and forecasts narrow to that category
- **AND** the category is named in the URL
