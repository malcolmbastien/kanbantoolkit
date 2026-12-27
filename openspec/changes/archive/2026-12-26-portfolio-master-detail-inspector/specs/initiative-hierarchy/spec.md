## RENAMED Requirements

- FROM: `### Requirement: Read-mode objective mapping shows mapped work only in its flow`
- TO: `### Requirement: Read-mode objective mapping shows mapped work only in its status list`

## MODIFIED Requirements

### Requirement: Portfolio objectives map eligible initiatives directly

With `objective.write`, each focused portfolio objective SHALL offer **Map an initiative** directly
while reading, never inside **Edit objectives**. The picker selects active root initiatives only.
Mapping sets objective attribution only; parent relationships are unchanged. Objective cards and
Edit objectives inventory SHALL NOT offer controls to unmap an initiative; its objective is
changed or cleared from the side drawer's **Parent** selector.

#### Scenario: Mapping from an objective while reading

- **WHEN** a writer with `objective.write` opens a portfolio objective and chooses **Map an initiative**
- **THEN** they can search for and choose an eligible root initiative without entering Edit objectives
- **AND** the objective shows the mapped count and draws the mapped initiative in its status list below
- **AND** the mapping survives a reload

#### Scenario: A read-only viewer

- **WHEN** a user without `objective.write` reads a portfolio board
- **THEN** the direct mapping control is not offered

#### Scenario: Removing a mapping

- **WHEN** a person removes an initiative from its objective
- **THEN** the portfolio objective card offers no remove or unmap button
- **AND** the initiative's side drawer Parent selector can choose No parent or another objective
- **AND** its parent relationship is unchanged

#### Scenario: Mapping is absent while editing objectives

- **WHEN** a writer opens **Edit objectives** on a portfolio board
- **THEN** no **Map an initiative** control is shown in the inventory
- **AND** mapping remains available after leaving the editor

### Requirement: Read-mode objective mapping shows mapped work only in its status list

While reading a portfolio, mapped initiatives SHALL be read in the focused objective's stage-
grouped status list beneath the **Map an initiative** control and its mapped count. A secondary
pill list of mapped initiative titles SHALL NOT sit beside the control.

#### Scenario: No secondary mapped-initiative list

- **WHEN** an objective has mapped initiatives while reading the portfolio
- **THEN** the mapped count and the objective's stage-grouped status list below show that work
- **AND** no pill list of mapped initiative titles is drawn beside **Map an initiative**

### Requirement: Portfolio objective cards show their derived reading

The focused objective detail SHALL show its glance reading: health pill (including **No
coverage**), percentage, bounded progress bar and done/total, description and key results as
statements. At Risk or Watch adds a compact callout naming the serving initiative and rule. Mapped
initiatives and the picker sit at the bottom as the stage-grouped status list; rail entries mirror
the health and progress reading at compact height.

#### Scenario: Card reading matches the glance

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its focused detail panel shows the same health level and progress percentage as its glance row
- **AND** its key results are listed as statements

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** its detail panel shows **At risk** and a callout naming the initiative and that rule
- **AND** the same reason is behind the glance’s At risk reading

#### Scenario: An objective with no mapping

- **WHEN** no initiative is mapped to an objective
- **THEN** its detail panel shows **No coverage** and draws no progress bar
- **AND** it says that no initiative is mapped to it

#### Scenario: An objective card is a mini dashboard

- **WHEN** a person reads a selected objective's detail panel on a wide portfolio board
- **THEN** the health, progress and warning tiles are compact rather than spanning the panel
- **AND** the progress bars have short bounded widths
- **AND** the mapped initiatives, mapping picker and status list sit at the bottom of the panel

### Requirement: Objective cards show mapped details under one Initiatives heading

The focused read-mode objective detail SHALL show its mapped initiatives under one **Initiatives**
heading with the mapped count. The Edit objectives inventory SHALL NOT show mapped initiative
details or initiative flows.

#### Scenario: Editing objectives with mapped initiatives

- **WHEN** a writer opens Edit objectives on an objective with mapped initiatives
- **THEN** the inventory shows only objective name, description and key result fields
- **AND** no Initiatives heading, mapped details or initiative flow is drawn in the editor

### Requirement: Portfolio surfaces use Soft Tint and Cap headers

The focused read-mode objective detail card and the read-mode period summary SHALL wear the Soft
Tint + Cap style used on team-board cards: a 3px violet top cap over a soft violet strip inside a
uniform 1px border. Rail entries SHALL stay quiet compact cards, and Edit objectives inventory
cards keep plain form chrome with no header.

#### Scenario: Objective cards match team-board headers

- **WHEN** a person opens a portfolio board
- **THEN** the focused detail card has a 3px violet top cap over its tinted header strip
- **AND** its left border is the same 1px hairline as its other edges, with no left accent stripe
- **AND** rail entries and Edit objectives inventory cards draw no card header

#### Scenario: Period panels use the same cap

- **WHEN** a person reads the period summary
- **THEN** the period summary wears a 3px violet top cap
- **AND** it draws no left accent border
- **AND** Edit objectives shows only objective inventory fields and no period header

## ADDED Requirements

### Requirement: Portfolio board uses a master-detail objective inspector

Below the period summary and **Portfolio at a glance**, the selected period's objectives SHALL form
a master-detail inspector. A left **Objectives** rail shows every objective at one uniform compact
height with title, health, progress and mapped-initiative count; the right renders exactly one
focused detail panel. Rail items and glance rows focus their objective; a period switch focuses its
first; narrow windows stack rail above detail.

#### Scenario: Uniform objective rail

- **WHEN** a portfolio period contains several objectives
- **THEN** every rail item has the same compact height
- **AND** each shows its objective title, health, progress and mapped-initiative count

#### Scenario: Selecting an objective focuses its detail

- **WHEN** a person selects a different objective in the rail or a **Portfolio at a glance** row
- **THEN** the right detail panel shows only that objective's reading, key results and initiatives
- **AND** the selected rail item is marked pressed

### Requirement: Focused objective detail lists initiatives by stage with risk notes

The focused detail panel SHALL list every mapped initiative in one scannable status list grouped
by stage in order **In Progress**, **Not Started**, **Backlog**, **Done**, each stage showing its
count. Each initiative row SHALL show its title, band and board origin, progress bar with
percentage and done/total, and plain-English risk notes from its health flags (or **No risk
flags**). Choosing the title SHALL open the initiative; its context menu SHALL remain available.

#### Scenario: Reading mapped initiatives across stages

- **WHEN** an objective has mapped initiatives in several stages
- **THEN** the detail panel groups them under In Progress, Not Started, Backlog and Done in that order
- **AND** each row names its board origin, progress and plain-English risk notes

#### Scenario: Opening a mapped initiative

- **WHEN** a person chooses an initiative title in the status list
- **THEN** the initiative's item panel opens
- **AND** right-clicking the row keeps the card context menu available
