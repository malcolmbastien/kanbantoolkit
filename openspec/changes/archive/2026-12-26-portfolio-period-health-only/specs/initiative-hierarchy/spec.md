## MODIFIED Requirements

### Requirement: Portfolio period summary names the focus period phase and time

At the top of the portfolio board SHALL sit a period summary for the focused period (running
first, else nearest upcoming, most recent past or undated). Identity, phase, time reading and
elapsed bar sit left. On the right, objective health is four separate status tiles — On track,
Watch, At risk, No coverage — each with a count in its tone, not tags in one Health cell. The card
omits objective, key-result and mapped-initiative counts (shown below) and stacks the dashboard on
narrow windows.

#### Scenario: The current period shows time left

- **WHEN** a period's window contains today
- **THEN** the top summary names it as the current period with **Active**
- **AND** it shows the days left and the elapsed share of the window in a short bar
- **AND** its objective-health tiles derive from the period’s rows

#### Scenario: Past, active and future periods are distinguished

- **WHEN** a portfolio has periods before, containing and after today
- **THEN** choosing each one in the period picker shows **Past**, **Active** and **Upcoming** respectively
- **AND** each shows its own time reading such as ended days ago, days left or starts in days

#### Scenario: No active period

- **WHEN** no period contains today
- **THEN** the summary reads the nearest upcoming period if one exists, else the most recently ended, else the undated period
- **AND** the summary’s wording matches that period’s phase

#### Scenario: Counts and health form a right-side dashboard

- **WHEN** a person reads the period summary on a wide portfolio board
- **THEN** four separate Objective health status tiles sit on the right, each with its own count and status tone
- **AND** no objective, key-result or mapped-initiative count tiles appear on the period card
- **AND** no grouped tag bundle sits in a single Health cell
