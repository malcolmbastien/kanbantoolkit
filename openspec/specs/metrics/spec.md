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

- **WHEN** a card enters Committed, spends 3 days in a queue lane and 1 day active, then is delivered
- **THEN** its flow efficiency reads 25%

#### Scenario: Backlog is not the team's wait

- **WHEN** an option spends 30 days in discovery, then commits and spends 1 day active before delivery
- **THEN** its flow efficiency reads 100%, not 1/31

#### Scenario: No recorded time yet

- **WHEN** an option is still in discovery and has not been committed
- **THEN** it carries no flow efficiency rather than a misleading zero

#### Scenario: The board's figure follows the window

- **WHEN** the Flow screen's window narrows the delivered sample
- **THEN** flow efficiency is the median over that same narrowed sample

#### Scenario: Blocked in an Active lane is waiting

- **WHEN** a committed card spends 2 days blocked in an Active lane and 2 days working there, then is delivered
- **THEN** its flow efficiency reads 50%

### Requirement: Lead time is committed to done, cycle time is In Progress to done

Lead time SHALL be measured from commitment (first entry into a delivery flow's Committed stage from discovery; creation for an item made in a committed delivery stage) to Done. Cycle time SHALL be measured from first entry to In progress to Done; a card that never enters In progress SHALL carry no cycle time. Both SHALL be derived from recorded moves, discovery time before commitment SHALL enter neither, and every figure SHALL name its sample.

#### Scenario: The backlog wait belongs to neither

- **WHEN** an option waits 20 days in discovery, then commits and works 2 days In progress before delivery
- **THEN** its lead time reads 2 days and its cycle time reads 2 days

#### Scenario: Delivered without In Progress

- **WHEN** a card moves from Committed straight to Done
- **THEN** it has a lead time and no cycle time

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

### Requirement: Flow reads delivery work only

The Flow view SHALL read only the board's delivery flows and their delivery moves. A discovery flow and any option, move, blockage or abandonment in it SHALL NOT contribute throughput, WIP, cycle time, lead time, flow efficiency or any Flow chart. A Program board's Flow SHALL ignore discovery flows when comparing linked workflows.

#### Scenario: Discovery work moves

- **WHEN** an option moves from Ideas to Explore and then to Ready to commit
- **THEN** no Flow reading or chart changes

#### Scenario: A program links a board with discovery

- **WHEN** a Program board's Flow compares linked workflows
- **THEN** discovery flows are not among the compared workflows

### Requirement: Flow organises its readings into URL-addressable sections

A team board's Flow view SHALL group its charts into **Cycle time**, **Work in progress** and
**Delivery & forecast** sections, with the summary readings, filters and Export CSV remaining
available above them. The active section SHALL be part of the place in the URL, with the default
section left out, and a reload or shared link SHALL open the same section. Invalid section values
SHALL fall back to the default.

#### Scenario: Switching sections

- **WHEN** a person opens Flow and chooses **Work in progress**
- **THEN** only the work-in-progress readings are shown below the shared header
- **AND** the URL names the section
- **AND** reloading keeps that section open

#### Scenario: A stale section link

- **WHEN** a link names a section this build does not know
- **THEN** Flow opens on the default **Cycle time** section and normalises the URL

#### Scenario: A narrow screen

- **WHEN** Flow is opened on a phone
- **THEN** the section switcher is reachable and every section lays out in one column without
  horizontal page overflow

### Requirement: Stage cycle time reports typical and tail time per delivery stage

For delivered cards in the selected window and scope, Flow SHALL report time spent in each delivery
stage — Committed and In Progress — as median, p85 and p95 days with the stage sample count. Stage
time SHALL exclude discovery and pre-commit time, count time between cells of the same stage as that
stage, and name thin samples using the Flow view's minimum sample rule. A card that never entered a
stage SHALL NOT join that stage's sample.

#### Scenario: Two stages with different durations

- **WHEN** delivered cards spent 2 days in Committed and 5 days in In Progress
- **THEN** Stage cycle time shows both stages with their own median, tail and sample count

#### Scenario: A card skips In Progress

- **WHEN** a card moves from Committed straight to Done
- **THEN** it contributes to Committed time and not to the In Progress sample

### Requirement: Aging WIP by stage compares open work with stage history

Flow SHALL show open delivery cards in their current stage — Committed or In Progress — with the
card's age measured from entering that stage, the current WIP count per stage, and historical
percentile markers for that stage derived from delivered cards in the selected window and scope.
Cards past the stage's p85 SHALL be distinguishable, blocked cards SHALL be marked, and a stage
with no usable history SHALL show ages without invented percentile lines. Selecting a card SHALL
open its drawer.

#### Scenario: Old work in In Progress

- **WHEN** a card has been in In Progress longer than the In Progress p85 for the window
- **THEN** Aging WIP marks it as past that stage's p85
- **AND** clicking it opens the card drawer

#### Scenario: No stage history yet

- **WHEN** no delivered cards exist for a stage in the window
- **THEN** the stage shows its open cards and ages without percentile markers

### Requirement: Stage readings share one sample and ignore discovery

Stage cycle time and the historical percentile markers on Aging WIP SHALL come from the same
delivered-card stage sample for the current window, cards flow and card type filters. Discovery
options, pre-commit time, archived or cancelled work and moves outside the selected scope SHALL NOT
contribute to stage time, samples or aging.

#### Scenario: Discovery options move

- **WHEN** an option moves through the discovery flow
- **THEN** stage cycle time, Aging WIP and the scatter's stage split do not change

### Requirement: Cards in flight is a compact oldest-in-stage list

The Work in progress section SHALL present open delivery cards as a compact list ordered oldest in
stage first, showing type mark, title, stage, blocked marker, age in stage, age since commitment
and whether the card is past or approaching that stage's historical p85. Every in-flight card SHALL
be rendered in a five-row-height list with its scrollbar shown by default.

#### Scenario: Reading the in-flight list

- **WHEN** a person opens the Work in progress section
- **THEN** the list shows the oldest cards in stage first with stage and p85 context
- **AND** all in-flight cards are reachable through its visible scrollbar

#### Scenario: Expanding the list

- **WHEN** more than five cards are in flight
- **THEN** the list scrolls inside its five-row height
- **AND** the paired WIP and age panel keeps the same height and position

### Requirement: WIP and age is a weekly chart with a summary

**WIP and age** SHALL plot one weekly column per week in the window, stacked into four age bands
since commitment, with a summary of current in-flight count, average age and cards older than seven
days, an average-WIP line, legend and folded table containing every week.

#### Scenario: Reading WIP over time

- **WHEN** a person reads WIP and age over any window
- **THEN** each column is a week with the four age bands
- **AND** the folded table matches the window's weeks

### Requirement: Stage cycle time and Cycle time distribution share a balanced row

Stage cycle time SHALL present its two delivery-stage rows with a shared day axis and an overall
cycle-time footer anchored at the bottom of its card. Cycle time distribution SHALL keep its
explanatory sentence and bucket table behind a **Details** disclosure so the two panels share one
row height without leaving a blank area below the two stage rows.

#### Scenario: Opening the Cycle time section

- **WHEN** a person opens the Flow Cycle time section on a wide window
- **THEN** Stage cycle time and Cycle time distribution sit top-aligned at the same height
- **AND** Stage cycle time shows its shared day axis and overall cycle footer below the two rows
- **AND** Cycle time distribution shows its histogram without an expanded bucket table

#### Scenario: Revealing the distribution details

- **WHEN** the person opens the **Details** disclosure on Cycle time distribution
- **THEN** the explanation and bucket table are shown inside the panel
- **AND** the panel's info control still reveals the same explanation

#### Scenario: Two stage rows still fill their card

- **WHEN** Stage cycle time reports only Committed and In Progress
- **THEN** its axis and overall footer anchor the bottom of the card
- **AND** no large empty area is left beneath the stage rows
