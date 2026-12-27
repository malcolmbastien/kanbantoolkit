## RENAMED Requirements

- FROM: `### Requirement: Read-mode objective mapping shows mapped work only in its status list`
- TO: `### Requirement: Read-mode objective mapping shows mapped work only in its mapped initiative list`
- FROM: `### Requirement: Objective cards show mapped details under one Initiatives heading`
- TO: `### Requirement: Objective cards show mapped details under one Mapped initiatives heading`
- FROM: `### Requirement: Focused objective detail lists initiatives by stage with risk notes`
- TO: `### Requirement: Focused objective detail lists mapped initiatives with expandable rollups`

## MODIFIED Requirements

### Requirement: Portfolio objectives map eligible initiatives directly

With `objective.write`, each focused portfolio objective SHALL offer **Map an initiative** directly
while reading, never inside **Edit objectives**. The picker selects active root initiatives only.
Mapping sets objective attribution only; parent relationships are unchanged. Objective cards and
Edit objectives fields SHALL NOT offer controls to unmap an initiative; its objective is
changed or cleared from the side drawer's **Parent** selector.

#### Scenario: Mapping from an objective while reading

- **WHEN** a writer with `objective.write` opens a portfolio objective and chooses **Map an initiative**
- **THEN** they can search for and choose an eligible root initiative without entering Edit objectives
- **AND** the objective shows the mapped count and draws the mapped initiative in its mapped initiative row below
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
- **THEN** no **Map an initiative** control is shown in the editing fields
- **AND** mapping remains available after leaving the editor

### Requirement: Read-mode objective mapping shows mapped work only in its mapped initiative list

While reading a portfolio, mapped initiatives SHALL be read in the focused objective's mapped
initiative rows beneath the **Map an initiative** control and its mapped count. A secondary pill
list of mapped initiative titles SHALL NOT sit beside the control.

#### Scenario: No secondary mapped-initiative list

- **WHEN** an objective has mapped initiatives while reading the portfolio
- **THEN** the mapped count and the objective's mapped initiative rows below show that work
- **AND** no pill list of mapped initiative titles is drawn beside **Map an initiative**

### Requirement: Objective cards show mapped details under one Mapped initiatives heading

The focused read-mode objective detail SHALL show its mapped initiatives under one **Mapped
initiatives (N)** heading with the mapped count, the hint **Click any row to expand rolled-up
issues** and the **Map an initiative** picker. Edit objectives SHALL NOT show mapped initiative
details or initiative flows.

#### Scenario: Reading an objective's mapped work

- **WHEN** a person reads a focused objective detail on a portfolio board
- **THEN** its mapped initiatives sit under one Mapped initiatives heading with the mapped count and expand hint
- **AND** the mapped initiative rows are the one place those initiatives are listed

#### Scenario: Editing objectives with mapped initiatives

- **WHEN** a writer opens Edit objectives on an objective with mapped initiatives
- **THEN** the editing fields show only objective name, description and key result fields
- **AND** no Mapped initiatives heading, mapped details or initiative flow is drawn while editing

### Requirement: Focused objective detail shows its derived reading

The focused objective detail SHALL show its derived reading: health pill (including **No
coverage**), percentage, bounded progress bar and done/total, description and key results as
statements. At Risk or Watch adds a compact callout naming the serving initiative and rule. Mapped
initiative rows and the picker sit at the bottom; rail entries mirror the health and progress
reading at compact height.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its focused detail panel shows the same health level and progress percentage as its rail item
- **AND** its key results are listed as statements

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** its detail panel shows **At risk** and a callout naming the initiative and that rule
- **AND** the same reason is behind the rail item's At risk reading

#### Scenario: An objective with no mapping

- **WHEN** no initiative is mapped to an objective
- **THEN** its detail panel shows **No coverage** and draws no progress bar
- **AND** it says that no initiative is mapped to it

#### Scenario: An objective card is a mini dashboard

- **WHEN** a person reads a selected objective's detail panel on a wide portfolio board
- **THEN** the health, progress and warning tiles are compact rather than spanning the panel
- **AND** the progress bars have short bounded widths
- **AND** the mapped initiative rows, mapping picker and list sit at the bottom of the panel

### Requirement: Focused objective detail lists mapped initiatives with expandable rollups

The focused detail panel SHALL list every mapped initiative as its own row, ordered by stage
(In Progress, Not Started, Backlog, Done) while keeping mapped order within a stage, with no
separate status-group headings. Each row SHALL show its stage badge, title, board origin, bounded
progress bar and percentage, derived status, and assignee faces or an unassigned mark; opening a
row SHALL expand its issue rollup and findings.

#### Scenario: Reading mapped initiatives across stages

- **WHEN** an objective has mapped initiatives in several stages
- **THEN** the detail panel lists them as individual rows in In Progress, Not Started, Backlog and Done order
- **AND** no separate status-group headings are drawn
- **AND** each row shows its stage badge, board origin, progress, derived status and assignee

#### Scenario: Expanding a rolled-up initiative

- **WHEN** a person clicks an initiative row or its chevron
- **THEN** the row expands showing **Issue rollup (done of total done)**, its band and board origin, and the plain-English health findings behind its issues
- **AND** clicking the row or chevron again collapses it

#### Scenario: A quiet initiative has no rolled-up issues

- **WHEN** a person expands an initiative with no health findings
- **THEN** the rollup says **No rolled-up issues.**

#### Scenario: Opening a mapped initiative

- **WHEN** a person chooses an initiative title in the list
- **THEN** the initiative's item panel opens
- **AND** right-clicking the row keeps the card context menu available
