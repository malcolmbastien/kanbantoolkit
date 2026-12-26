# metrics Specification

## Purpose

Defines the Flow view's readings: what is counted, over which work, and what the view refuses to
invent.

## Requirements

### Requirement: Flow readings come from recorded moves

Cycle time, throughput and work in progress SHALL be derived from the card movement history the
server records, never from a separate metrics table. A card that has not moved SHALL NOT receive a
synthetic cycle time.

#### Scenario: A card with no moves

- **WHEN** a card has never moved between columns
- **THEN** it is not part of a cycle-time sample

### Requirement: A reading names its window and sample

A flow reading SHALL state the window it covers and the number of cards behind it. A sample below the
view's minimum SHALL be shown as insufficient rather than as a percentile.

#### Scenario: A young board

- **WHEN** fewer cards have completed than the minimum sample
- **THEN** the view says the sample is too small
- **AND** it does not print a percentile

### Requirement: Flow is per cards flow

A team board's Flow view SHALL read its cards flows, keeping each flow's own columns and cards apart,
and SHALL NOT count initiatives or archived work as throughput. Initiative delivery history and
forecasting SHALL be read on the separate Planning view, which counts completed initiatives including
archived delivered ones.

#### Scenario: Two cards flows on one board

- **WHEN** a board carries two cards flows
- **THEN** each flow's moves are read against its own columns

### Requirement: A program board's Flow compares its linked workflows

A **program** board SHALL offer a **Flow** view, and a **portfolio** board SHALL NOT. The program Flow
view SHALL read each active linked workflow independently from its owning board and compare them at
high level only, without detailed charts, a forecast or a CSV export. Readings SHALL NOT be summed
across workflows. Archived or missing source workflows SHALL be omitted, and an empty overview SHALL
say there are no linked workflows.

#### Scenario: Comparing linked workflows

- **WHEN** a program links cards and initiatives workflows and opens Flow
- **THEN** cards workflows appear under **Cards workflows** and initiatives workflows under
  **Initiatives workflows**
- **AND** no team chart, forecast or CSV export is offered

#### Scenario: Independently read workflows

- **WHEN** two linked workflows have different throughput and delivery times
- **THEN** each workflow shows its own readings
- **AND** no combined total or blended percentage is shown

#### Scenario: A portfolio has no Flow

- **WHEN** a portfolio board is opened or a `view=flow` link names it
- **THEN** it offers no **Flow** tab
- **AND** the link lands on its strategy map without a Flow view and normalises the URL

#### Scenario: A program with no linked workflows

- **WHEN** a program with no linked workflows opens Flow
- **THEN** the overview says there are no linked workflows yet

### Requirement: Program Flow shows high-level cards and initiatives readings

Each linked **cards** workflow SHALL show In flight, Delivered in the window, Lead time, Cycle time
and Flow efficiency, using the team Flow readings and naming thin samples. Each linked
**initiatives** workflow SHALL show Open committed initiatives, In Backlog, Delivered in the window,
Delivery time and Oldest open, using the Planning view's clocks with archived completed initiatives
included and discarded branches excluded.

#### Scenario: Linked cards workflow readings

- **WHEN** a program Flow overview reads a linked cards workflow
- **THEN** it shows in-flight and delivered counts, median lead and cycle times and flow efficiency
- **AND** a thin or empty time sample is said plainly rather than given an invented number

#### Scenario: Linked initiatives workflow readings

- **WHEN** a program Flow overview reads a linked initiatives workflow
- **THEN** it shows open, Backlog, delivered, delivery time and oldest-open readings
- **AND** its delivery sample follows the Planning clocks and sample size

### Requirement: Program Flow shares its window in the link

The program Flow view SHALL offer the same 4, 8, 12 or 26 week or all-history window as a team Flow,
SHALL apply it to deliveries and time samples, and SHALL keep it in the URL. In-flight and open
counts SHALL remain as of now.

#### Scenario: The shared window belongs to the link

- **WHEN** a person chooses a 4-week window on the program Flow view
- **THEN** the delivered and time readings narrow to that window
- **AND** the URL carries `range=4` and a reload restores the same reading

### Requirement: Flow efficiency names the working share of a card's life

A card's flow efficiency SHALL be its unblocked Active-lane time divided by its total time since commitment. Blocked time counts as waiting (denominator only); time before commitment enters neither side. It SHALL show in Flow & History while committed, and the Flow screen SHALL report its median across the delivered sample, with the count.

#### Scenario: A card that mostly waited

- **WHEN** a card leaves Backlog, spends 3 days in a queue lane and 1 day active, then is delivered
- **THEN** its flow efficiency reads 25%

#### Scenario: Backlog is not the team's wait

- **WHEN** a card spends 30 days in Backlog, then 1 day active and is delivered
- **THEN** its flow efficiency reads 100%, not 1/31

#### Scenario: No recorded time yet

- **WHEN** a card is still in Backlog and has not been committed
- **THEN** it carries no flow efficiency rather than a misleading zero

#### Scenario: The board's figure follows the window

- **WHEN** the Flow screen's window narrows the delivered sample
- **THEN** flow efficiency is the median over that same narrowed sample

#### Scenario: Blocked in an Active lane is waiting

- **WHEN** a committed card spends 2 days blocked in an Active lane and 2 days working there, then is delivered
- **THEN** its flow efficiency reads 50%

### Requirement: Lead time is committed to done, cycle time is In Progress to done

Lead time SHALL be measured from commitment (first exit from Backlog; creation for a card made into a committed column) to Done. Cycle time SHALL be measured from first entry to In Progress to Done; a card that never enters In Progress SHALL carry no cycle time. Both SHALL be derived from recorded moves, and every figure SHALL name its sample.

#### Scenario: The backlog wait belongs to neither

- **WHEN** a card waits 20 days in Backlog, works 2 days In Progress and is delivered
- **THEN** its lead time reads 2 days and its cycle time reads 2 days

#### Scenario: Delivered without In Progress

- **WHEN** a card moves from Backlog straight to Done
- **THEN** it has a lead time and no cycle time

### Requirement: Backlog health is read apart from delivery

The Flow screen SHALL report the backlog's own health — how many cards sit in Backlog now, and how
old they are (median and oldest) — as three labelled readings (Waiting, Median age and Oldest with
the oldest card's title) aligned on one row, apart from the delivery figures. No backlog card SHALL
enter the lead, cycle, throughput or efficiency samples, and backlog age SHALL NOT be charged to
team speed.

#### Scenario: Reading a backlog with old work

- **WHEN** a board holds cards in Backlog
- **THEN** the Flow screen shows Waiting, Median age and Oldest as aligned readings under the
  header figures
- **AND** the Oldest reading names the oldest card

#### Scenario: An old backlog, a fast team

- **WHEN** the backlog holds old cards while committed work delivers quickly
- **THEN** backlog health shows the old backlog
- **AND** the lead and cycle figures still read only the committed work

### Requirement: Flow definitions and chart explanations stay on demand

The Flow view SHALL keep its time glossary and chart explanations available on demand rather than
as permanently expanded blocks or long always-visible notes. A **Definitions** control SHALL reveal
the glossary defining Created, Committed, Lead time, Cycle time and Flow efficiency, and each
chart panel's info control SHALL reveal that panel's explanation.

#### Scenario: Opening Flow

- **WHEN** a person opens the Flow view
- **THEN** the glossary and per-panel chart notes are not expanded above the charts
- **AND** activating **Definitions** shows the time glossary
- **AND** activating a chart panel's info control shows its explanation

### Requirement: Flow forecast assumptions are revealed on demand

Forecast assumptions SHALL be available through an info control on the Flow forecast cards rather
than printed as long notes beneath the readings. Revealing it SHALL state the trial count, sampled
weeks, weekly throughput assumption and that dependencies are not modelled.

#### Scenario: Forecast assumptions

- **WHEN** a person opens the Flow forecast card's info control
- **THEN** it states the trial count, sampled weeks, weekly throughput assumption and that dependencies are not modelled

### Requirement: Flow exports from the header and names its forecast panel

The delivered-cards CSV export SHALL sit at the top-right of the Flow header card, above the
header readings, and SHALL keep exporting every card delivered in the window. The Flow view's
bottom panel SHALL be titled **Forecast**, distinct from the separate Planning view.

#### Scenario: Export placement

- **WHEN** a person opens the Flow view
- **THEN** **Export CSV** sits at the top-right of the header card above the readings
- **AND** pressing it downloads the delivered cards' CSV

#### Scenario: Forecast panel name

- **WHEN** a person views Flow's lower panel
- **THEN** it is titled **Forecast** and not **Planning**

### Requirement: Flow omits filler provenance and summary copy

The Flow view SHALL show only its readings, controls and chart marks for context: it SHALL NOT
print a header provenance or history-coverage line, an "as of now" note, a faint-week footnote under
Cycle time by week, a "Net flow over the window" summary line, or a weeks-with-movement summary
sentence under Flow stability.

#### Scenario: Header and controls copy

- **WHEN** a person opens the Flow view
- **THEN** no "Read from the cards' own moves", "Moves recorded since", move-history coverage or
  "In flight and delivered are as of now" copy appears
- **AND** the Export CSV and Definitions controls remain

#### Scenario: Chart copy

- **WHEN** Cycle time by week and Flow stability render
- **THEN** no faint-week footnote, "Net flow over the window" summary line or weeks-with-movement
  summary sentence appears
- **AND** the weekly cycle boxes, stability net bars and clearing/accumulating legend remain
