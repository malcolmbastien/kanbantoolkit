## MODIFIED Requirements

### Requirement: Focused objective detail lists mapped initiatives with expandable rollups

The focused detail panel SHALL list each mapped initiative as its own stage-ordered row (In
Progress, Not Started, Backlog, Done; mapped order within a stage), with no status-group headings
and aligned columns (badge, title, origin, bar, percentage, status, assignee) at wide widths. Each
row shows its single-line badge, title, origin, bounded bar and percentage, derived status and
assignee; expanding it shows its warnings and links.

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
- **AND** N matches the warning findings shown when the row expands: own warnings, specific warning issues and subtree findings

#### Scenario: A quiet on-track initiative

- **WHEN** an in-progress initiative carries no warnings
- **THEN** its row's derived status reads **On schedule**
- **AND** no **0 issues** count is printed

#### Scenario: Stage badges stay on one line

- **WHEN** a mapped initiative row draws its stage badge at any width
- **THEN** the badge text does not wrap onto a second line

#### Scenario: Expanding a rolled-up initiative

- **WHEN** a person clicks an initiative row or its chevron
- **THEN** the row expands under its non-empty warning sections: **Initiative warnings**, **Issues with warnings** and **Work below**
- **AND** the expanded header does not repeat the initiative's own band or board origin
- **AND** no done-of-total count appears beside the headings
- **AND** each specific issue shows its warning labels, its title, its board origin and an **Open in board** link
- **AND** findings that name no specific issue stay as summary lines
- **AND** clicking the row or chevron again collapses it

#### Scenario: A quiet initiative has no rolled-up issues

- **WHEN** a person reads an initiative with no health findings
- **THEN** its row draws no expand chevron and opens no rollup
- **AND** no **No issues with warnings.** filler message is drawn
- **AND** its row keeps its derived quiet status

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

### Requirement: Initiative warnings read separately from connected issue warnings

The expanded warning rollup SHALL split findings into **Initiative warnings** for warnings on the
initiative itself, **Issues with warnings** for specific connected cards, and **Work below** for
subtree findings that name no issue. Each section SHALL appear only when it has findings, and the
row's warning count SHALL sum all three.

#### Scenario: An initiative with its own warning and connected issues

- **WHEN** an initiative has both an own warning and specific connected issues
- **THEN** Initiative warnings shows the own warning in its own rows above Issues with warnings
- **AND** the own warning is not repeated in the connected issue list
- **AND** the row's warning count matches all findings shown
