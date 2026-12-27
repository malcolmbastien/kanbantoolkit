## MODIFIED Requirements

### Requirement: Portfolio period summary names the focus period phase and time

At the top of the portfolio board SHALL sit a period summary for the focused period: a running
period first (most recently begun), else nearest upcoming, most recent past or undated. It SHALL
show the period name, phase chip (**Past**, **Active**, **Upcoming** or **No window**), time
reading, short bounded elapsed bar when windowed, work counts and health counts. Period headings
and the Edit-period header SHALL carry the same phase and time wording.

#### Scenario: The current period shows time left

- **WHEN** a period's window contains today
- **THEN** the top summary names it as the current period with **Active**
- **AND** it shows the days left and the elapsed share of the window in a short bar
- **AND** its objective, key-result and mapped-initiative counts and health chips derive from the period’s rows

#### Scenario: Past, active and future periods are distinguished

- **WHEN** a portfolio has periods before, containing and after today
- **THEN** their summary and map headings show **Past**, **Active** and **Upcoming** respectively
- **AND** each shows its own time reading such as ended days ago, days left or starts in days

#### Scenario: No active period

- **WHEN** no period contains today
- **THEN** the summary reads the nearest upcoming period if one exists, else the most recently ended, else the undated period
- **AND** the summary’s wording matches that period’s phase

## ADDED Requirements

### Requirement: Portfolio at a glance has no Period column

**Portfolio at a glance** SHALL draw Objective, Key results, Coverage, Progress and Health columns
and SHALL NOT draw a Period column or repeat each row's period name, window, phase or time
reading. Objectives SHALL remain ordered by period, and period phase and time SHALL be read in the
period summary and map headings.

#### Scenario: The glance omits periods

- **WHEN** a person opens a portfolio board
- **THEN** **Portfolio at a glance** has no **Period** column
- **AND** each row shows only the objective, key results, coverage, progress and health
- **AND** no period phase or time reading is drawn inside a row

#### Scenario: Period readings remain above the glance

- **WHEN** a portfolio has past, active and upcoming periods
- **THEN** their phase and time readings appear in the period summary and map headings
- **AND** objective rows stay ordered by their period
