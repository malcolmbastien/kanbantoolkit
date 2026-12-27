## RENAMED Requirements

- FROM: `### Requirement: Focused objective detail shows its derived reading`
- TO: `### Requirement: Objective rail shows the derived reading and focused detail keeps warnings`

## MODIFIED Requirements

### Requirement: Portfolio board uses a master-detail objective inspector

Below the period summary, the selected period's objectives SHALL form a master-detail inspector.
No separate Portfolio at a glance table SHALL be drawn. A left **Objectives** rail shows every
objective at one uniform compact height with title, health and progress including done-of-total; it
SHALL NOT draw a Mapped initiatives line. The right renders exactly one focused detail panel. Rail
items focus their objective; a period switch focuses its first; narrow windows stack rail above
detail.

#### Scenario: Uniform objective rail

- **WHEN** a portfolio period contains several objectives
- **THEN** every rail item has the same compact height
- **AND** each shows its objective title, health, progress percentage, progress bar and done-of-total count
- **AND** no rail item draws a Mapped initiatives line

#### Scenario: No duplicate glance table

- **WHEN** a person opens a portfolio board
- **THEN** the board shows the period summary and master-detail inspector
- **AND** no separate Portfolio at a glance table or coverage grid is drawn

#### Scenario: Selecting an objective focuses its detail

- **WHEN** a person selects a different objective in the rail
- **THEN** the right detail panel shows only that objective's warning when present, key results and mapped initiatives
- **AND** the selected rail item is marked pressed

### Requirement: Objective rail shows the derived reading and focused detail keeps warnings

The Objectives rail SHALL carry each objective's health pill, progress percentage, progress bar and
done-of-total count. The focused objective detail SHALL NOT repeat Health or Progress tiles. At
Risk or Watch SHALL add a compact warning callout naming the serving initiatives and rules;
description, key results as inline statements and mapped initiative rows follow.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its rail item shows its health level, progress percentage and done-of-total count
- **AND** the focused detail draws no Health or Progress tiles

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** its focused detail shows the rolled-up warning callout naming the initiative and that rule
- **AND** the same reason is behind the rail item's At risk reading

#### Scenario: An objective with no mapping

- **WHEN** no initiative is mapped to an objective
- **THEN** its rail item shows **No coverage** and **No mapped work**
- **AND** its focused detail draws no Health or Progress tiles, warning callout or progress bar
- **AND** it says that no initiative is mapped to it

#### Scenario: An objective card is a mini dashboard

- **WHEN** a person reads a selected objective's detail panel on a wide portfolio board
- **THEN** the warning callout is compact rather than spanning the panel
- **AND** no Health or Progress tiles are repeated from the rail
- **AND** the mapped initiative rows, mapping picker and list sit at the bottom of the panel

### Requirement: Focused objective detail lists mapped initiatives with expandable rollups

The focused detail panel SHALL list every mapped initiative as its own row, ordered by stage
(In Progress, Not Started, Backlog, Done) while keeping mapped order within a stage, with no
separate status-group headings. Each row SHALL show its stage badge, title, board origin, bounded
progress bar and percentage, derived status, and assignee faces or an unassigned mark; opening a
row SHALL expand its issue rollup with specific warning issues and links.

#### Scenario: Reading mapped initiatives across stages

- **WHEN** an objective has mapped initiatives in several stages
- **THEN** the detail panel lists them as individual rows in In Progress, Not Started, Backlog and Done order
- **AND** no separate status-group headings are drawn
- **AND** each row shows its stage badge, board origin, progress, derived status and assignee

#### Scenario: Expanding a rolled-up initiative

- **WHEN** a person clicks an initiative row or its chevron
- **THEN** the row expands showing **Issue rollup (done of total done)**, its band and board origin, and the specific issues named by health rules
- **AND** each specific issue shows its warning labels, a title link opening the issue, its board origin and an **Open in board** link
- **AND** findings that name no specific issue stay as summary lines
- **AND** clicking the row or chevron again collapses it

#### Scenario: A quiet initiative has no rolled-up issues

- **WHEN** a person expands an initiative with no health findings
- **THEN** the rollup says **No rolled-up issues.**

#### Scenario: Opening a mapped initiative

- **WHEN** a person chooses an initiative title in the list
- **THEN** the initiative's item panel opens
- **AND** right-clicking the row keeps the card context menu available

#### Scenario: Opening a specific issue from the rollup

- **WHEN** a person chooses a specific issue title in an expanded rollup
- **THEN** that issue's item panel opens
- **AND** choosing **Open in board** on that issue opens the board that holds it
