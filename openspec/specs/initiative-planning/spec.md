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
p85/p95 and count, and oldest open age. It SHALL show delivery throughput per four-week period, a
one-week delivery-time distribution, an Open initiatives list with stage, progress and finish
reference, and a Delivered initiatives list newest first. Rows SHALL open the item panel.

#### Scenario: A delivered initiative row

- **WHEN** a person clicks a delivered initiative row
- **THEN** its item panel opens
- **AND** an archived delivered initiative opens read-only

#### Scenario: A board with no history

- **WHEN** no initiative was delivered in the window
- **THEN** the charts say so in words rather than drawing an empty axis

### Requirement: The Planning reading lives in the URL

Planning SHALL offer a window of 6, 12 or 24 four-week periods or all recorded history capped at 26
periods, and an initiative-category filter when the board defines categories. The window and
category SHALL be in the URL and restored on reload, and an unknown category SHALL fall back to
every category.

#### Scenario: The URL keeps the reading

- **WHEN** a person selects 6 periods and reloads the link
- **THEN** the view opens on 6 periods with the same delivered sample

#### Scenario: Category filter

- **WHEN** a board with initiative categories selects Workstream
- **THEN** the history, open list and forecasts narrow to that category
- **AND** the category is named in the URL

### Requirement: Planning forecasts when open initiatives are done

Planning SHALL forecast when all open initiatives are done, reporting p50/p85/p95 dates from seeded
Monte Carlo trials over the delivered-per-period counts in the window. The shared scope control
SHALL optionally add Backlog initiatives to the open scope.

#### Scenario: Answering with enough history

- **WHEN** the window has at least 4 periods and 3 delivered initiatives and there is open scope
- **THEN** the card shows p50/p85/p95 dates and the trial and sample counts

#### Scenario: Planning from the Backlog

- **WHEN** the person ticks the Backlog scope control
- **THEN** the open scope count increases by the Backlog initiatives

### Requirement: Planning forecasts capacity by a date

Planning SHALL report how many initiatives can be delivered by a chosen date at 50%, 85% and 95%
confidence, and the share of trials delivering at least a planned count. Trials SHALL draw
delivered-per-period counts for the periods until the date, including a partial final period
proportionally.

#### Scenario: Capacity and a planned count

- **WHEN** a person enters a planned number and a future date
- **THEN** the card shows the confidence counts and the chance of delivering at least that number

### Requirement: Forecast assumptions and refusals are stated

Forecasts SHALL make their trial count, sampled periods, fixed scope, assumption that the future
cadence resembles the window, and that dependencies are not modelled available on demand through
an info control on each forecast card rather than printing them as long always-visible notes. They
SHALL refuse below 4 periods and 3 delivered initiatives, and refuse a date not after today,
naming what is missing rather than inventing a range.

#### Scenario: Assumptions on demand

- **WHEN** a person opens a forecast card's info control
- **THEN** it states the trial count and sampled periods and that scope stays fixed with dependencies not modelled

#### Scenario: A thin or empty board

- **WHEN** fewer than 4 periods or fewer than 3 initiatives were delivered
- **THEN** both forecasts refuse with the counts that are missing
- **AND** no dates or confidence range are invented

#### Scenario: A past date

- **WHEN** the capacity date is not after today
- **THEN** the card asks for a date after today

### Requirement: An open initiative carries a historical finish reference

Each open initiative row SHALL show a likely-finish reference from its commitment plus the window’s
p50/p85 delivery times. Past a mark it SHALL say so rather than moving the date forward; an
uncommitted or unknown commitment SHALL be named.

#### Scenario: A committed open initiative

- **WHEN** the window has a delivery sample and the initiative is committed
- **THEN** the row shows its likely and 85% reference dates

#### Scenario: Past the tail

- **WHEN** the initiative is already past the window’s p85 reference
- **THEN** the row says it is past p85 rather than showing a future 85% date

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
