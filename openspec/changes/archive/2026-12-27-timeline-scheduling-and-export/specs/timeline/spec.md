## ADDED Requirements

### Requirement: Timeline critical path and float are derived readings

From target windows and wait-for links the timeline SHALL derive earliest/latest dates, total/free float and critical links: calendar days inclusive, a single-day target as one point with a next-day boundary, due dates ignored, missing dates reported and cycles refused. The Critical path lens SHALL mark critical bars/links rose, draw dashed float for the rest, explain itself and name incomplete links without writing work; it lives in `tlcritical` and saved views.

#### Scenario: Reading the controlling chain

- **WHEN** a person turns Critical path on
- **THEN** critical bars and links are marked and non-critical bars with float carry a dashed float bar
- **AND** the legend names both and the address says `tlcritical=1`

#### Scenario: Missing dates

- **WHEN** a dependency touches an item with no target dates
- **THEN** the pass reports that link as incomplete and the legend names the missing item

### Requirement: Dependency cascade is opt-in and atomic

The timeline SHALL offer an opt-in Reschedule dependents setting (default off). Dragging a blocker with it on SHALL preview ghost bars and conflicts: Backlog/Not Started dependents shift forward preserving duration, In Progress/Done work stays fixed as a conflict, and Alt/Option moves only the dragged item. Cascade commits as one atomic `setSchedule` batch, leaves due dates untouched and refuses all changes if any target is uneditable; the setting lives in `tlcascade` and saved views.

#### Scenario: Sliding a blocker

- **WHEN** a person drags a blocker later with Reschedule dependents on
- **THEN** ghost bars preview unstarted dependents shifting and their patches commit in the same batch

#### Scenario: Started dependent conflict

- **WHEN** a dependent is In Progress or Done and would overlap the moved blocker
- **THEN** it stays fixed and the preview reports the conflict

### Requirement: Timeline supports multi-select and keyboard scheduling

Shift-click SHALL select or deselect editable bars, the chart SHALL show the selection count and
a clear-selection action, and dragging any selected bar SHALL move the whole selection in one
atomic batch with one undo entry. A focused bar, milestone, due marker or resize handle SHALL
move or resize by one day with ←/→ (with the cascade rule when enabled). Read-only or locked work
SHALL offer no selection or handles.

#### Scenario: Moving a selection

- **WHEN** a person shift-clicks two bars and drags one a day later
- **THEN** both move together and one Undo restores both

#### Scenario: Keyboard nudge

- **WHEN** a focused span receives ArrowRight
- **THEN** its target window moves one day later and the change is logged and undoable

### Requirement: Timeline reading can be copied and exported

**Copy link** SHALL copy the canonical complete timeline address (board, view, scale, grouping,
sort, filters, columns, dependency layer, critical path, cascade and colour lens) to the
clipboard. **Export CSV** SHALL download a read-only CSV of the filtered visible rows using the
chosen label columns, escaping commas, quotes and line breaks, without changing the workspace or
reading.

#### Scenario: Exporting the filtered view

- **WHEN** a person filters the timeline and chooses Export CSV
- **THEN** a CSV downloads with the selected columns and matching rows, and the plan is unchanged

#### Scenario: Sharing the reading

- **WHEN** a person copies the link and opens it elsewhere
- **THEN** the scale, filters, columns and lenses return
