## MODIFIED Requirements

### Requirement: Portfolio period summary names the focus period phase and time

At the top of the portfolio board SHALL sit a period summary for the focused period: a running
period first (most recently begun), else nearest upcoming, most recent past or undated. It SHALL
show the period name, phase chip (**Past**, **Active**, **Upcoming** or **No window**), time
reading, short bounded elapsed bar when windowed, work counts and health counts. The summary
picker and the Edit-period header SHALL carry the same phase and time wording.

#### Scenario: The current period shows time left

- **WHEN** a period's window contains today
- **THEN** the top summary names it as the current period with **Active**
- **AND** it shows the days left and the elapsed share of the window in a short bar
- **AND** its objective, key-result and mapped-initiative counts and health chips derive from the period’s rows

#### Scenario: Past, active and future periods are distinguished

- **WHEN** a portfolio has periods before, containing and after today
- **THEN** choosing each one in the period picker shows **Past**, **Active** and **Upcoming** respectively
- **AND** each shows its own time reading such as ended days ago, days left or starts in days

#### Scenario: No active period

- **WHEN** no period contains today
- **THEN** the summary reads the nearest upcoming period if one exists, else the most recently ended, else the undated period
- **AND** the summary’s wording matches that period’s phase

### Requirement: Portfolio at a glance has no Period column

**Portfolio at a glance** SHALL draw Objective, Key results, Coverage, Progress and Health columns
for the selected period's objectives and SHALL NOT draw a Period column or repeat each row's
period name, window, phase or time reading. Period phase and time SHALL be read in the period
summary and toolbar header.

#### Scenario: The glance omits periods

- **WHEN** a person opens a portfolio board
- **THEN** **Portfolio at a glance** has no **Period** column
- **AND** each row shows only the objective, key results, coverage, progress and health
- **AND** no period phase or time reading is drawn inside a row

#### Scenario: Period readings remain above the glance

- **WHEN** a portfolio has past, active and upcoming periods
- **THEN** their phase and time readings appear in the period summary and toolbar header
- **AND** the glance rows are the objectives of the period selected in the picker

## ADDED Requirements

### Requirement: Portfolio reads one objective set per period

Every objective SHALL belong to exactly one period through `Objective.periodId`. The period
selected in the read summary's picker SHALL drive **Portfolio at a glance** and the strategy map,
which SHALL show only that period's objectives. In **Edit objectives**, the toolbar's selected
period SHALL show only that period's objective set for editing. A period with no objectives SHALL
name itself in the empty state.

#### Scenario: Switching periods changes the objective set

- **WHEN** a portfolio has objectives in several periods and a person chooses another period
- **THEN** the summary, **Portfolio at a glance** rows and strategy map cards show only the newly selected period's objectives
- **AND** the previous period's objectives are no longer drawn

#### Scenario: Editing shows the selected period's set

- **WHEN** a writer opens **Edit objectives**
- **THEN** only the selected period's objective set is editable on the map
- **AND** changing the toolbar period picker switches the visible objective set

#### Scenario: An empty period

- **WHEN** the selected period has no objectives
- **THEN** the map and glance draw no objective cards or rows
- **AND** the empty state names the selected period

### Requirement: Objective cards move and copy objectives between periods

In **Edit objectives**, each objective card SHALL offer a period picker that moves it to another
existing period, appended to that period's order while keeping its id, key results and attribution.
When a later period exists, **Copy to next period** SHALL create a new objective in that next period
with copied title, description and key results but no attribution. Both actions SHALL participate in
the draft's **Save**/**Cancel**.

#### Scenario: Moving an objective to another period

- **WHEN** a writer chooses another period in an objective card's period picker
- **THEN** the objective leaves the current period's set and appears in the target period's set
- **AND** its key results and mapped initiatives remain with it

#### Scenario: Copying an objective into the next period

- **WHEN** a writer chooses **Copy to next period** on an objective
- **THEN** a new objective appears in the next chronological period with copied key results
- **AND** mapped initiatives stay with the original objective
- **AND** the copy can be edited, saved or discarded with the draft
