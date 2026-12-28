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
- **THEN** the row expands under its non-empty warning sections: **Initiative warnings**, **Work below with warnings** and **General warnings**
- **AND** the expanded header does not repeat the initiative's own band or board origin
- **AND** no done-of-total count appears beside the headings
- **AND** each specific issue shows its warning labels, its title as a link to its origin board, and its board origin when issues span boards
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
- **THEN** its origin board opens with that issue's drawer open there
- **AND** the portfolio board itself opens no card drawer

### Requirement: Work below with warnings rows align and stay compact

Expanded **Work below with warnings** rows SHALL align warning labels, issue titles and any origin
column and stay compact. Each issue title SHALL be the link to its origin board; no separate Open
in board action SHALL sit beside it. A shared origin board appears once in the section heading only
when it differs from the mapped initiative's origin; rows SHALL NOT repeat it. Mixed-board rows
keep a per-row origin. Headings and issue titles body; chips and origins meta.

#### Scenario: Reading several warning issue rows

- **WHEN** a person expands an initiative whose issues carry different numbers of warning labels
- **THEN** issue titles share a left edge and each issue row stays one compact line
- **AND** each title is the link to its origin board, with no separate Open in board action
- **AND** a shared issue board appears once in the section heading when it differs from the mapped initiative's origin, or not at all when it matches

#### Scenario: Issues on several boards

- **WHEN** an expanded initiative's warning issues live on different boards
- **THEN** each issue row carries its board-origin column and the section heading names no single board

#### Scenario: Reading the warning card type

- **WHEN** a person reads the expanded Work below with warnings card
- **THEN** issue titles and headings read at body size, and chips and origins read at meta size

### Requirement: A portfolio board opens no card side drawer

A portfolio board SHALL NOT open the card side drawer from any interaction or URL. Mapped
initiative titles SHALL stay read-only text; a warning issue title SHALL be a link that opens the
issue on its origin board with its drawer open there, and the mapped initiative's board-origin
button SHALL do the same for that initiative.

#### Scenario: Reading a portfolio board with item interactions

- **WHEN** a person clicks a mapped initiative title or opens a portfolio URL naming an item
- **THEN** the portfolio board stays visible and no card side drawer opens there
- **AND** clicking a warning issue title or a mapped initiative's board-origin button opens that item on its origin board with its drawer open there

### Requirement: Portfolio open-in-board actions open the item on its home board

The mapped initiative's board-origin button and a warning issue's title link SHALL open the item
on its origin board: navigate to that board and open the item in its drawer there. The portfolio
board itself SHALL still render no card drawer, and mapped initiative titles SHALL remain
read-only in place.

#### Scenario: Opening a mapped initiative

- **WHEN** a person chooses a mapped initiative's board-origin button on a portfolio board
- **THEN** the initiative's home board opens
- **AND** the initiative's drawer is open there showing that initiative

#### Scenario: Opening a warning issue

- **WHEN** a person chooses a warning issue's title link in the expanded rollup
- **THEN** the issue's home board opens with that issue's drawer open
