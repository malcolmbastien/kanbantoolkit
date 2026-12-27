## REMOVED Requirements

### Requirement: Portfolio period summary names the focus period phase and time

**Reason**: The objective-health dashboard moved out of the period card into the left Objectives rail, so the summary now carries only the period's identity, phase, picker and time reading.

**Migration**: Replaced below by **Portfolio period summary names the focus period and time** and **Objective health sits above the Objectives rail**.

## ADDED Requirements

### Requirement: Portfolio period summary names the focus period and time

At the top of the portfolio board SHALL sit a period summary for the focused period (running
first, else nearest upcoming, most recent past or undated). Identity, phase, time reading and
elapsed bar sit on the left; the card carries no objective-health dashboard. It omits objective,
key-result and mapped-initiative counts, which live below.

#### Scenario: The current period shows time left

- **WHEN** a period's window contains today
- **THEN** the top summary names it as the current period with **Active**
- **AND** it shows the days left and the elapsed share of the window in a short bar
- **AND** it carries no Objective health dashboard

#### Scenario: Past, active and future periods are distinguished

- **WHEN** a portfolio has periods before, containing and after today
- **THEN** choosing each one in the period picker shows **Past**, **Active** and **Upcoming** respectively
- **AND** each shows its own time reading such as ended days ago, days left or starts in days

#### Scenario: No active period

- **WHEN** no period contains today
- **THEN** the summary reads the nearest upcoming period if one exists, else the most recently ended, else the undated period
- **AND** the summary’s wording matches that period’s phase

### Requirement: Objective health sits above the Objectives rail

Four separate Objective health tiles — On track, Watch, At risk, No coverage, each with a count
and status tone — SHALL sit at the top of the left Objectives rail, above the Objectives heading
and list, not on the period card or over the selected detail card.

#### Scenario: Reading objective health on a wide portfolio board

- **WHEN** a person opens a portfolio board with objectives in the selected period
- **THEN** four status tiles sit in the left rail column above the Objectives list
- **AND** the period summary carries no health dashboard
- **AND** the health panel ends left of the focused detail column
