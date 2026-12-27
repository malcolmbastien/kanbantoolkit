## MODIFIED Requirements

### Requirement: Focused objective detail lists mapped initiatives with expandable rollups

The focused detail panel SHALL list every mapped initiative as its own row, ordered by stage
(In Progress, Not Started, Backlog, Done) while preserving mapped order within a stage, with no
separate status-group headings. Each row SHALL show its stage badge, title, board origin, bounded
progress bar and percentage, derived status and assignee mark; opening a row SHALL expand its
issue rollup with specific warning issues and links.

#### Scenario: Reading mapped initiatives across stages

- **WHEN** an objective has mapped initiatives in several stages
- **THEN** the detail panel lists them as individual rows in In Progress, Not Started, Backlog and Done order
- **AND** no separate status-group headings are drawn
- **AND** each row shows its stage badge, board origin, progress, derived status and assignee

#### Scenario: Reading a row with health warnings

- **WHEN** an initiative carries health warnings
- **THEN** its row's derived status reads **N warnings** in the risk or watch tone
- **AND** the count names warning findings, not the number of specific issues behind them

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

### Requirement: Objective rail shows the derived reading and focused detail keeps warnings

The Objectives rail SHALL carry each objective's health pill, segmented progress bar,
`percent% · done/total done` and initiative count. The focused objective detail SHALL lead with
static information (description and inline Key Results), then the warning callout headed **Health
warnings (At risk)** or **Health warnings (Watch)**, then mapped initiatives. It SHALL NOT repeat
Health or Progress tiles.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its rail item shows its health level, segmented progress bar and `percent% · done/total done`
- **AND** the focused detail draws no Health or Progress tiles

#### Scenario: Static information leads the focused detail

- **WHEN** a person reads a focused objective detail with description and key results
- **THEN** the description and inline Key Results appear above the warning callout and mapped initiatives
- **AND** the mapped initiatives section follows them

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** its focused detail shows the **Health warnings (At risk)** callout naming the initiative and that rule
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
- **AND** the static information leads, then the warning callout, then the mapped initiative rows and mapping picker
