## RENAMED Requirements

- FROM: `### Requirement: Issues with warnings rows align and stay compact`
- TO: `### Requirement: Work below with warnings rows align and stay compact`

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
- **THEN** the row expands under its non-empty warning sections: **Initiative warnings**, **Work below with warnings** and **Overall work below**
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

### Requirement: Work below with warnings rows align and stay compact

Expanded **Work below with warnings** rows SHALL align their warning labels, issue titles, board
origins and **Open in board** links in columns at wide widths, independent of how many warning
labels an issue carries, and SHALL stay compact rather than stretching each row vertically. The
card's type SHALL be a step larger than surrounding micro meta: body-size heading and general
findings, meta-size chips, origins and action links, and body-size issue titles.

#### Scenario: Reading several warning issue rows

- **WHEN** a person expands an initiative whose specific issues carry different numbers of warning labels
- **THEN** every issue title starts at the same left edge, and the board origin and Open in board columns end at the same right edge
- **AND** each issue row stays one compact line

#### Scenario: Reading the warning card type

- **WHEN** a person reads the expanded Work below with warnings card
- **THEN** issue titles and the heading read at body size, and warning chips, board origins and Open in board links read at meta size

### Requirement: Warning issue titles stay whole in narrow containers

The **Work below with warnings** card SHALL enable its aligned issue-row grid only when the card
itself is at least `44rem` wide. In a narrower container, issue rows SHALL wrap and the issue title
SHALL wrap whole rather than clipping.

#### Scenario: A narrower warning card container

- **WHEN** a person views the expanded Work below with warnings card in a container narrower than `44rem`
- **THEN** the issue row switches to the wrapping layout
- **AND** the issue title stays whole without being clipped

### Requirement: Initiative warnings read separately from connected issue warnings

The expanded warning rollup SHALL split findings into **Initiative warnings** for warnings on the
initiative itself, **Work below with warnings** for specific connected cards, and **Overall work
below** for subtree findings that name no issue. Each section SHALL appear only when it has
findings, and the row's warning count SHALL sum all three. All three section headings SHALL use the
same normal-case body-size bold heading style, never uppercase micro type.

#### Scenario: An initiative with its own warning and connected issues

- **WHEN** an initiative has both an own warning and specific connected issues
- **THEN** Initiative warnings shows the own warning in its own rows above Work below with warnings
- **AND** the own warning is not repeated in the connected issue list
- **AND** the row's warning count matches all findings shown

#### Scenario: Reading a whole-subtree finding

- **WHEN** a person expands an initiative whose only remaining finding names no specific issue
- **THEN** **Overall work below** shows the finding as a summary line
- **AND** its heading is normal case at the same body size as the other warning headings
