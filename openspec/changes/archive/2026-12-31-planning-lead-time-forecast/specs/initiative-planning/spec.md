## MODIFIED Requirements

### Requirement: Planning shows historical delivery and open initiatives

Planning SHALL show header readings for open, Backlog, delivered in the window, delivery time with
p85/p95 and count, and oldest open age. It SHALL show delivery throughput per calendar month, a
one-week delivery-time distribution, an Open initiatives list with stage, progress and forecast
finish, and a Delivered initiatives list newest first. Rows SHALL open the item panel.

#### Scenario: A delivered initiative row

- **WHEN** a person clicks a delivered initiative row
- **THEN** its item panel opens
- **AND** an archived delivered initiative opens read-only

#### Scenario: A board with no history

- **WHEN** no initiative was delivered in the window
- **THEN** the charts say so in words rather than drawing an empty axis

### Requirement: The Planning reading lives in the URL

Planning SHALL offer a window of 6, 12 or 24 calendar months or all recorded history capped at two
years of monthly charts, and an initiative-category filter when the board defines categories. The
window and category SHALL be in the URL and restored on reload, and an unknown category SHALL fall
back to every category. Canonical month windows SHALL use `months=`; old `periods=` links SHALL
still read as months.

#### Scenario: The URL keeps the reading

- **WHEN** a person selects 6 months and reloads the link
- **THEN** the view opens on 6 months with the same delivered sample

#### Scenario: Category filter

- **WHEN** a board with initiative categories selects Workstream
- **THEN** the history, open list and forecasts narrow to that category
- **AND** the category is named in the URL

### Requirement: Planning forecasts capacity by a date

Planning SHALL report how many selected open initiatives can be delivered by a chosen date at 50%,
85% and 95% confidence, and the share of trials delivering at least a planned count. Trials SHALL
count sampled initiative finishes on or before the date from the same lead-time model.

#### Scenario: Capacity and a planned count

- **WHEN** a person enters a planned number and a future date
- **THEN** the card shows the confidence counts and the chance of delivering at least that number

### Requirement: Forecast assumptions and refusals are stated

Forecasts SHALL make their trial count, delivered-initiative sample size, fixed scope, elapsed-time
conditioning, independent-capacity assumption and that dependencies are not modelled available on
demand through an info control. They SHALL refuse with no scope, no delivered history, fewer than
3 delivered initiatives, unknown commitment, or a date not after today, naming what is missing.

#### Scenario: Assumptions on demand

- **WHEN** a person opens a forecast card's info control
- **THEN** it states trials, delivered sample, elapsed conditioning and that scope stays fixed with
  dependencies not modelled

#### Scenario: A thin or empty board

- **WHEN** fewer than 3 initiatives were delivered or no open scope exists
- **THEN** the forecasts refuse with the missing sample or scope
- **AND** no dates or confidence range are invented

#### Scenario: A past date

- **WHEN** the capacity date is not after today
- **THEN** the card asks for a date after today

### Requirement: Open initiatives reads targets, risk, age and commitment balance

The **Open initiatives** section SHALL show a sortable open list with category, stage, progress,
target date, forecast finish, chance by target and risk status, plus **Initiative age by stage**
and **Commitments vs deliveries** charts. Age SHALL use time since commitment with delivery
p50/p85 bands; commitments and deliveries SHALL use calendar months with an open-WIP line.

#### Scenario: Reading open initiatives

- **WHEN** a person opens the **Open initiatives** section
- **THEN** sorting by target date, risk or oldest works and the two planning charts render
- **AND** clicking an initiative or age dot opens its drawer

## ADDED Requirements

### Requirement: An open initiative carries a forecast finish

Each open initiative row SHALL show its forecast p50/p85 finish drawn from elapsed-conditioned
delivery times, and its chance of finishing by its target date when it has one. When history
cannot answer, the row SHALL name the missing commitment or sample rather than inventing a date.

#### Scenario: A committed open initiative

- **WHEN** the window has enough delivery history and the initiative is committed
- **THEN** the row shows its forecast p50 and p85 finish dates and target chance

#### Scenario: Past the tail

- **WHEN** an initiative is already past the observed duration sample
- **THEN** the row marks it as past history rather than hiding the condition

### Requirement: Planning forecasts selected open initiatives from lead times

Planning SHALL forecast when the selected open initiatives are done, reporting p50/p85/p95 dates
from seeded Monte Carlo trials over delivered-initiative delivery times, conditioned on each
initiative's elapsed time since commitment. Coverage SHALL be independent across selected
initiatives, with a visible comparison of current open WIP against historical average open WIP.

#### Scenario: Answering with enough history

- **WHEN** the window has at least 3 delivered initiatives and there is open scope
- **THEN** the card shows p50/p85/p95 dates and the trial and delivered-initiative counts
- **AND** each selected initiative has its own forecast finish distribution

#### Scenario: An initiative already older than the sample

- **WHEN** a selected initiative has spent longer since commitment than every delivered duration
- **THEN** its forecast adds one p85 tail and is marked as past recorded history

### Requirement: Planning shows a target timeline instead of period capacity

Planning SHALL show a **Target timeline** over the next six calendar months: targeted demand counts
committed open initiatives by target end (else due) month, and forecast p85 finishes count the
selected scope's forecast finish month. It SHALL compare the two side by side rather than showing
capacity per throughput period.

#### Scenario: Target month beyond forecast month

- **WHEN** a committed open initiative targets March and its forecast p85 finish falls in April
- **THEN** the Target timeline counts it in March demand and April forecast finishes

### Requirement: History shows monthly delivery trends

The **History** section SHALL show throughput by calendar month without a capacity line, delivery
time by calendar month as a range chart with overall median and p85 lines, the delivery-time
distribution and the delivered list, keeping every month's numbers in the tables.

#### Scenario: Reading delivery trends

- **WHEN** a person opens **History**
- **THEN** delivery time by month shows its boxes, median and p85 lines
- **AND** throughput is drawn by calendar month with its numbers table

## REMOVED Requirements

### Requirement: Planning forecasts when open initiatives are done

### Requirement: An open initiative carries a historical finish reference

### Requirement: Planning compares capacity with targeted demand

### Requirement: History shows delivery trends and capacity
