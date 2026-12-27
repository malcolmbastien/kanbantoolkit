## REMOVED Requirements

### Requirement: Warning issue titles stay whole when the drawer narrows the board

**Reason**: A portfolio board opens no card side drawer, so the drawer cannot narrow it.

**Migration**: Replaced by **Warning issue titles stay whole in narrow containers** below.

## MODIFIED Requirements

### Requirement: Focused objective detail lists mapped initiatives with expandable rollups

The focused detail panel SHALL list each mapped initiative as its own stage-ordered row (In
Progress, Not Started, Backlog, Done; mapped order within a stage), with no status-group headings
and aligned columns (badge, title, origin, bar, percentage, status, assignee) at wide widths. Each
row shows its single-line badge, title, origin, bounded bar and percentage, derived status and
assignee; expanding it shows its **Issues with warnings** and links.

#### Scenario: Reading mapped initiatives across stages

- **WHEN** an objective has mapped initiatives in several stages
- **THEN** the detail panel lists them as individual rows in In Progress, Not Started, Backlog and Done order
- **AND** no separate status-group headings are drawn
- **AND** each row shows its stage badge, board origin, progress, derived status and assignee

#### Scenario: Wide rows align their columns

- **WHEN** an objective has several mapped initiatives on a wide window
- **THEN** the stage badge, title, board origin, progress bar, percentage, status and avatar each start in the same column on every row
- **AND** on a narrow window the facts wrap inside each row

#### Scenario: Reading a row with health warnings

- **WHEN** an initiative carries health warnings
- **THEN** its row's derived status reads **N warnings** in the risk or watch tone
- **AND** N matches the warning findings shown when the row expands: each specific warning issue plus each general finding

#### Scenario: A quiet on-track initiative

- **WHEN** an in-progress initiative carries no warnings
- **THEN** its row's derived status reads **On schedule**
- **AND** no **0 issues** count is printed

#### Scenario: Stage badges stay on one line

- **WHEN** a mapped initiative row draws its stage badge at any width
- **THEN** the badge text does not wrap onto a second line

#### Scenario: Expanding a rolled-up initiative

- **WHEN** a person clicks an initiative row or its chevron
- **THEN** the row expands under the heading **Issues with warnings** with the specific issues named by health rules
- **AND** the expanded header does not repeat the initiative's own band or board origin
- **AND** no done-of-total count appears beside the heading
- **AND** each specific issue shows its warning labels, its title, its board origin and an **Open in board** link
- **AND** findings that name no specific issue stay as summary lines
- **AND** clicking the row or chevron again collapses it

#### Scenario: A quiet initiative has no rolled-up issues

- **WHEN** a person expands an initiative with no health findings
- **THEN** the rollup says **No issues with warnings.**

#### Scenario: Opening a mapped initiative

- **WHEN** a person reads a mapped initiative row on the portfolio board
- **THEN** choosing its title keeps the portfolio board in place and opens no item panel
- **AND** choosing its board-origin button opens the board that holds it
- **AND** right-clicking the row keeps the card context menu available

#### Scenario: Opening a specific issue from the rollup

- **WHEN** a person chooses a specific issue title in an expanded rollup
- **THEN** the portfolio board stays in place and no item panel opens
- **AND** choosing **Open in board** on that issue opens the board that holds it

## ADDED Requirements

### Requirement: A portfolio board opens no card side drawer

A portfolio board SHALL NOT open the card side drawer from any interaction or URL. Mapped
initiative and warning issue titles SHALL be read-only text; the mapped initiative's board-origin
button and an issue's **Open in board** link SHALL navigate to the item's origin board.

#### Scenario: Reading a portfolio board with item interactions

- **WHEN** a person clicks a mapped initiative title, a warning issue title, or opens a portfolio URL naming an item
- **THEN** the portfolio board stays visible and no card side drawer opens
- **AND** the board-origin button and **Open in board** link remain available to navigate to the origin board

### Requirement: Warning issue titles stay whole in narrow containers

The **Issues with warnings** card SHALL enable its aligned issue-row grid only when the card itself
is at least `44rem` wide. In a narrower container, issue rows SHALL wrap and the issue title SHALL
wrap whole rather than clipping.

#### Scenario: A narrower warning card container

- **WHEN** a person views the expanded Issues with warnings card in a container narrower than `44rem`
- **THEN** the issue row switches to the wrapping layout
- **AND** the issue title stays whole without being clipped
