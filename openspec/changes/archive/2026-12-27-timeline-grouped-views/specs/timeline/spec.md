## ADDED Requirements

### Requirement: Timeline groups, sorts and toggles label columns

The timeline SHALL offer grouping by hierarchy, board, primary owner, stage or priority, sorting
within groups by start date, end date, title or priority, and toggling label columns for dates,
board, type/kind, status, owner and progress. Non-hierarchy groupings SHALL flatten the filtered
entries beneath synthetic group headings; a matching descendant keeps its swimlane heading in
hierarchy mode. Group and sort choices SHALL NOT change the work.

#### Scenario: Grouping by stage

- **WHEN** a person chooses Stage grouping
- **THEN** the chart draws a synthetic heading per matching stage with its entries beneath
- **AND** changing the sort reorders entries inside each stage without writing anything

#### Scenario: Hiding a label column

- **WHEN** a person turns Progress off in Label columns
- **THEN** the frozen rows stop showing percentages
- **AND** the bars and dates stay in place

### Requirement: Timeline reading is addressable and savable

The timeline's scale, grouping, sort, filters, label columns and dependency visibility SHALL be
written into the page address and restored from it. Each filter choice SHALL carry its matching
count under every other active filter. The timeline SHALL save named readings per board in this
browser only, with Apply, Active marking, Update and Delete; corrupt stored entries SHALL be
skipped rather than breaking the view.

#### Scenario: Sharing a grouped reading

- **WHEN** a person copies a timeline link after grouping by stage, sorting by title and hiding a column
- **THEN** opening the link restores the scale, grouping, sort, filters, columns and dependency layer

#### Scenario: Saving and deleting a timeline view

- **WHEN** a person saves the current reading as a view, changes the chart and applies the saved view
- **THEN** the saved reading returns exactly
- **AND** deleting the active saved view clears the active timeline filters

### Requirement: Timeline filters show choice counts

Each timeline filter (board, owner, stage, priority) SHALL show how many entries match that choice
under every other active filter, ignoring the field's own filter. Search remains the text query
and warnings/done remain toggles.

#### Scenario: Reading a filter's counts

- **WHEN** a person opens the timeline filter panel with an owner filter active
- **THEN** owner choices count all entries while board, stage and priority choices respect the owner filter
