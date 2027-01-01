# initiative-planning Specification

## Purpose

Defines the Planning view's lighter initiative-level reading: which initiatives count, how their
commitment and delivery are derived from the work below them, what history is shown, and the Monte
Carlo forecasts a team plans a quarter with.

## Requirements

### Requirement: Planning reads a board’s top-level initiatives

Planning SHALL read a team or program board’s own initiatives flow, archived completed initiatives
included. Only roots within that board’s initiative population SHALL count as delivery units: a
nested initiative counts through its parent on the same board, while one whose parent is on another
board is this board’s own unit. Leaves SHALL be read across boards, and discarded branches SHALL be
excluded.

#### Scenario: Completed history survives filing

- **WHEN** a delivered initiative and its leaves are archived from Done
- **THEN** Planning includes it in delivered history
- **AND** the board’s own Board view stays unchanged

#### Scenario: A nested initiative counts once

- **WHEN** one initiative is nested under another on the same board
- **THEN** only the parent counts as a delivery unit
- **AND** a team initiative whose parent is on a program board counts on its own team board

#### Scenario: A discarded initiative is not a delivery

- **WHEN** an initiative is archived unfinished
- **THEN** it is absent from delivered throughput and delivery times

### Requirement: Planning is offered on team and program boards only

A team or program board SHALL offer a Planning view. A portfolio board SHALL NOT offer Planning, and a
planning link to it SHALL land on its strategy map with the URL normalised.

#### Scenario: A program reads its own outcomes

- **WHEN** a person opens a program board with owned initiatives
- **THEN** Planning is offered and reads those initiatives

#### Scenario: A portfolio has no Planning

- **WHEN** a person opens a portfolio board, with or without a planning link
- **THEN** its strategy map is shown
- **AND** no Planning view or URL parameter remains

### Requirement: Delivery is derived from the work below an initiative

Commitment SHALL be the first time any leaf leaves Backlog (or creation when created committed);
delivery SHALL be when the last leaf reaches Done. Delivery time SHALL be delivery minus commitment
in days. No status, delivery date or estimate SHALL be stored, and archiving SHALL NOT be the
delivery timestamp. A no-work initiative SHALL read from its own placement and moves.

#### Scenario: A delivered initiative

- **WHEN** the first leaf leaves Backlog on day 1 and the last leaf reaches Done on day 31
- **THEN** its delivery time is 30 days

#### Scenario: A no-work initiative

- **WHEN** an initiative has no work below it and its own placement reaches Done
- **THEN** its delivery comes from that placement
- **AND** its commitment comes from its own moves

### Requirement: Missing move history is said rather than guessed

When move history is unavailable, commitment SHALL be reported unknown. Delivery-time and forecast
claims that need commitment SHALL be suppressed; delivery dates still come from Done stamps.

#### Scenario: History still loading

- **WHEN** an instance has not answered with the moves yet
- **THEN** delivered rows keep their Done dates
- **AND** an open row says commitment is unknown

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

### Requirement: Workspace-wide move history follows leaves across boards

On an instance, Planning SHALL read moves through `GET /api/workspace/movements` with no board id,
merging the answer with local logs once per entry id. With a board id, the existing board-scoped
route SHALL behave as before. A static deployment SHALL read local copies.

#### Scenario: Leaves on another board

- **WHEN** a program initiative’s leaves sit on a team board
- **THEN** Planning derives its commitment and delivery from those leaves’ recorded moves

### Requirement: Planning definitions and chart notes stay compact

Planning SHALL keep its delivery glossary and per-panel explanations available on demand through
an inline **Definitions** control and each panel's info control rather than as permanently
expanded blocks or long always-visible notes. **Definitions** SHALL name Committed, Delivered,
Delivery time and Forecasts.

#### Scenario: Opening Planning

- **WHEN** a person opens the Planning view
- **THEN** the delivery glossary is not expanded in the page
- **AND** activating **Definitions** shows the glossary
- **AND** each panel's info control shows that panel's explanation

### Requirement: Planning reads delivery work only

Planning SHALL read only the board's delivery flows and the delivery work below its top-level initiatives. Discovery options, discovery moves and abandoned discovery options SHALL NOT appear as initiatives, deliveries, open or backlog counts, commitment dates, delivery times or forecast samples.

#### Scenario: An option in discovery

- **WHEN** an option sits in Ready to commit on the board's discovery flow
- **THEN** Planning shows no delivery unit or forecast entry for it

#### Scenario: Options discarded before commitment

- **WHEN** several options are discarded from discovery
- **THEN** Planning's open, delivered and delivery-time readings do not change

#### Scenario: Delivery leaves unaffected

- **WHEN** a leaf card is delivered through a delivery flow
- **THEN** Planning reads its delivery exactly as before

### Requirement: Planning organises its readings into URL-addressable sections

Planning SHALL group its readings into **Plan**, **Open initiatives** and **History** tabs with
the header readings, window, category and Definitions above them. The active section SHALL be in
the URL with **Plan** as the silent default, and an unknown section SHALL fall back to Plan.

#### Scenario: Switching Planning sections

- **WHEN** a person chooses **History** on Planning
- **THEN** the history readings show and the URL names `section=history`
- **AND** reloading restores that section

### Requirement: Forecast scope is a selectable view of committed open initiatives

Planning SHALL provide an inline scope chooser for the committed open initiatives used by the
forecast: the default is all committed open initiatives in scope, and a person may select a
subset, clear all or restore all. The chosen scope SHALL NOT be stored on the initiative.

#### Scenario: Narrowing the forecast

- **WHEN** a person opens **Change scope** and clears one open initiative
- **THEN** the forecast's remaining count drops by one
- **AND** **Select all** restores every committed open initiative and **Clear** produces a no-scope refusal

### Requirement: Planning compares initiative targets with historical delivery

Planning SHALL read an initiative's target end date, falling back to its due date, and compare it
with the window's p50/p85 delivery reference to classify open initiatives as On track, Tight, At
risk, Past target, No target or Unassessed. It SHALL show a target-date risk summary and planning
gaps for open initiatives needing a target, work below, commitment or a past p85 reference.

#### Scenario: Target risk on the Plan tab

- **WHEN** a committed open initiative's target date is after p85
- **THEN** it counts as On track; between p50 and p85 as Tight; before p50 as At risk; and a target
  already gone as Past target

#### Scenario: Missing target or work

- **WHEN** an open initiative has no target date or no leaves below it
- **THEN** Planning lists that gap in **Planning gaps**

### Requirement: Open initiatives reads targets, risk, age and commitment balance

The **Open initiatives** section SHALL show a sortable open list with category, stage, progress,
target date, forecast finish, chance by target and risk status, plus **Initiative age by stage**
and **Commitments vs deliveries** charts. Age SHALL use time since commitment with delivery
p50/p85 bands; commitments and deliveries SHALL use calendar months with an open-WIP line.

#### Scenario: Reading open initiatives

- **WHEN** a person opens the **Open initiatives** section
- **THEN** sorting by target date, risk or oldest works and the two planning charts render
- **AND** clicking an initiative or age dot opens its drawer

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
