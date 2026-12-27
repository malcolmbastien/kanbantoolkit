## MODIFIED Requirements

### Requirement: Objective cards show mapped details under one Mapped initiatives heading

The focused read-mode objective detail SHALL show its mapped initiatives under one **Mapped
initiatives (N)** heading with the mapped count and the **Map an initiative** picker, with no hint
line. Edit objectives SHALL NOT show mapped initiative details or initiative flows.

#### Scenario: Reading an objective's mapped work

- **WHEN** a person reads a focused objective detail on a portfolio board
- **THEN** its mapped initiatives sit under one Mapped initiatives heading with the mapped count
- **AND** no expand-hint line is drawn above the list
- **AND** the mapped initiative rows are the one place those initiatives are listed

#### Scenario: Editing objectives with mapped initiatives

- **WHEN** a writer opens Edit objectives on an objective with mapped initiatives
- **THEN** the editing fields show only objective name, description and key result fields
- **AND** no Mapped initiatives heading, mapped details or initiative flow is drawn while editing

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
- **AND** each specific issue shows its warning labels, a title link opening the issue, its board origin and an **Open in board** link
- **AND** findings that name no specific issue stay as summary lines
- **AND** clicking the row or chevron again collapses it

#### Scenario: A quiet initiative has no rolled-up issues

- **WHEN** a person expands an initiative with no health findings
- **THEN** the rollup says **No issues with warnings.**

#### Scenario: Opening a mapped initiative

- **WHEN** a person chooses an initiative title in the list
- **THEN** the initiative's item panel opens
- **AND** right-clicking the row keeps the card context menu available

#### Scenario: Opening a specific issue from the rollup

- **WHEN** a person chooses a specific issue title in an expanded rollup
- **THEN** that issue's item panel opens
- **AND** choosing **Open in board** on that issue opens the board that holds it
