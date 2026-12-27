## MODIFIED Requirements

### Requirement: Portfolio period summary names the focus period phase and time

At the top of the portfolio board SHALL sit a period summary for the focused period (running
period first, else nearest upcoming, most recent past or undated). Its identity, phase chip, time
reading and bounded elapsed bar SHALL sit left; objective, key-result and mapped-initiative counts
and health badges SHALL be compact dashboard tiles on the right, stacking below on narrow windows.
The picker and Edit-period header keep the same wording.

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

#### Scenario: Counts and health form a right-side dashboard

- **WHEN** a person reads the period summary on a wide portfolio board
- **THEN** the objective, key-result and mapped-initiative counts sit in dashboard tiles on the right of the card
- **AND** the health badges sit in a Health tile there
- **AND** the empty bottom strip is gone while narrow windows stack the dashboard below the period clock
