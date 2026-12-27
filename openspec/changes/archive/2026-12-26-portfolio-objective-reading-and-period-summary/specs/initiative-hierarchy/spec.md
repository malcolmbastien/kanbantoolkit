## ADDED Requirements

### Requirement: Portfolio objective cards show their derived reading

Every objective card on a portfolio strategy map SHALL show the same derived reading as its row in
**Portfolio at a glance**: a health pill (**At risk**, **Watch**, **On track**, or **No coverage**
when nothing is mapped), a progress bar with percentage and `done of total` for mapped work, and its
key results as statements. When the health is At risk or Watch the card SHALL show a callout naming
the serving initiative and the health-rule reasons behind it. The reading SHALL derive from the same
rows as the glance and recompute live, with no score or health field stored on the objective.

#### Scenario: Card reading matches the glance

- **WHEN** a person opens a portfolio board
- **THEN** each objective card shows the same health level and progress percentage as its glance row
- **AND** its key results are listed as statements

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** the card shows **At risk** and a callout naming the initiative and that rule
- **AND** the same reason is behind the glance’s At risk reading

#### Scenario: An objective with no mapping

- **WHEN** no initiative is mapped to an objective
- **THEN** its card shows **No coverage** and draws no progress bar
- **AND** it says that no initiative is mapped to it

### Requirement: Portfolio period summary names the focus period phase and time

At the top of the portfolio board SHALL sit a period summary for the focused period: a running
period first (most recently begun), else nearest upcoming, most recent past or undated. It SHALL
show the period name, phase chip (**Past**, **Active**, **Upcoming** or **No window**), time
reading, elapsed bar when windowed, work counts and health counts. Period headings, glance cells
and the Edit-period header SHALL carry the same phase and time wording.

#### Scenario: The current period shows time left

- **WHEN** a period's window contains today
- **THEN** the top summary names it as the current period with **Active**
- **AND** it shows the days left and the elapsed share of the window
- **AND** its objective, key-result and mapped-initiative counts and health chips derive from the period’s rows

#### Scenario: Past, active and future periods are distinguished

- **WHEN** a portfolio has periods before, containing and after today
- **THEN** their headings and glance cells show **Past**, **Active** and **Upcoming** respectively
- **AND** each shows its own time reading such as ended days ago, days left or starts in days

#### Scenario: No active period

- **WHEN** no period contains today
- **THEN** the summary reads the nearest upcoming period if one exists, else the most recently ended, else the undated period
- **AND** the summary’s wording matches that period’s phase
