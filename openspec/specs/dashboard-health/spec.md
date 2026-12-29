# dashboard-health Specification

## Purpose

Defines the dashboard's reading of a board's initiatives: status, progress, attention and health.

## Requirements

### Requirement: The dashboard reads the same initiatives as the board

The dashboard SHALL list the board's initiatives from the same population and rollup the initiatives flow uses. A portfolio SHALL read only the initiatives mapped to its objectives.

#### Scenario: A team board dashboard

- **WHEN** a person opens a team board's dashboard
- **THEN** every initiative on that board appears once
- **AND** its progress comes from the work below it

#### Scenario: A portfolio dashboard

- **WHEN** a person opens a portfolio dashboard
- **THEN** it reads the initiatives mapped to its objectives
- **AND** it does not read unmapped initiatives or invent a second population of cards

### Requirement: Status is the derived stage

The dashboard's Status column SHALL show the initiative's derived section. It SHALL NOT be editable there.

#### Scenario: Work moves below an initiative

- **WHEN** the work below an initiative moves from Not Started to In Progress
- **THEN** its dashboard status changes without a status edit

### Requirement: Health separates the level from its reasons

The Health column SHALL show Watch, At risk or On track as the high-level status. Individual rules SHALL appear as specific reasons beneath it, not as peer-level status badges.

#### Scenario: An initiative is at risk

- **WHEN** an initiative has blocked or waiting work below it
- **THEN** its health level reads At risk
- **AND** the blocked or waiting reason is named beneath that level

#### Scenario: An initiative is healthy

- **WHEN** no health rule fires
- **THEN** its health level reads On track
- **AND** no warning reasons are invented

### Requirement: Attention signals are actionable filters

The dashboard's attention tiles SHALL count the signals on the board's work and narrow the review list to the items carrying one.

#### Scenario: Blocked work is selected

- **WHEN** a person selects the Blocked tile
- **THEN** the review list shows the items carrying that signal
- **AND** All issues returns to the whole list

### Requirement: The initiative cell does not repeat its children as pips

The dashboard's initiative column SHALL name the initiative and, when it has child initiatives, the number of those children. It SHALL NOT draw the child card pips; their progress is carried by **Work progress** and their issues by **Health**.

#### Scenario: An initiative has child cards

- **WHEN** a person reads the dashboard row of an initiative with cards and child initiatives below it
- **THEN** the initiative cell names the initiative and its child initiative count
- **AND** it draws no child card pips
- **AND** the Work progress and Health columns still carry those readings

### Requirement: A parent warning is visible on the card it names

When an initiative's health reading names a card, opening that card SHALL show that reason from the card's point of view under **From the parent initiative**, naming the initiative. The card SHALL NOT repeat a parent rule it already shows as its own warning. When several initiative ancestors raise the same rule for the card, the nearest one SHALL be named.

#### Scenario: A committed initiative has a Backlog card

- **WHEN** an initiative's health reading says a card below is still in Backlog while the initiative is committed
- **THEN** opening that Backlog card shows it is still in Backlog while its initiative is committed, stated from the card's perspective
- **AND** it names the parent initiative
- **AND** the parent's name is a way to open it

#### Scenario: The card already carries the rule

- **WHEN** a parent initiative and the card both report the same blocked, waiting, late-start or unowned reading
- **THEN** the card shows its own warning once
- **AND** the parent section does not repeat it

### Requirement: Staleness has one name

The dashboard SHALL use **Stale** for the condition wherever it names it: an initiative's health reason, the attention tile and the attention signal on a card or initiative. An age may follow the word. A card's plain age chip MAY still say how many days it has been in its lane without calling it Stale.

#### Scenario: The same condition in both columns

- **WHEN** an initiative is committed and nothing below it has moved for 54 days
- **THEN** its Health column reason reads **Stale 54d**
- **AND** the attention band calls the same signal **Stale**

#### Scenario: An age chip is not a second name

- **WHEN** a card shows `59d in lane`
- **THEN** that is read as its age
- **AND** the condition's name, where the dashboard names it, is still **Stale**

### Requirement: A portfolio dashboard's attention band filters its initiative table

On a portfolio board, the Needs attention band SHALL filter the Initiatives table and SHALL NOT repeat those initiatives in a second table. It SHALL offer **All warnings**, which narrows the table to initiatives carrying any signal; toggling it off or clearing the filter SHALL restore every initiative. The summary SHALL report the filtered count against the whole initiative set.

#### Scenario: A portfolio dashboard opens

- **WHEN** a person opens a portfolio board's dashboard
- **THEN** the Initiatives table shows every initiative
- **AND** **All warnings** shows the number carrying at least one signal

#### Scenario: All warnings is selected

- **WHEN** a person chooses **All warnings**
- **THEN** the Initiatives table narrows to the initiatives carrying any signal
- **AND** the summary names the filtered count and the total initiatives

#### Scenario: The filter is cleared

- **WHEN** a person toggles **All warnings** off or chooses **Clear filter**
- **THEN** the Initiatives table shows every initiative again

### Requirement: A program dashboard separates tracked initiatives from linked attention

On a program board, the Initiatives table SHALL show the initiatives placed on that board. The Needs attention band SHALL list the initiatives from the boards the program links, excluding the program's own initiatives, archived work and finished work. Each linked row SHALL name the board that carries it, and opening the row SHALL open that board. The band SHALL offer **All linked** and the usual signal tiles.

#### Scenario: A program dashboard opens

- **WHEN** a person opens a program board's dashboard
- **THEN** the Initiatives table shows the program's own initiatives
- **AND** Needs attention lists initiatives from the linked boards
- **AND** the program's own initiatives do not appear in the linked list

#### Scenario: A linked row is opened

- **WHEN** a person opens a linked initiative from Needs attention
- **THEN** the row names its board
- **AND** the board that carries it opens with the initiative

#### Scenario: Nothing is linked or flagged

- **WHEN** a program has no linked initiatives carrying a signal
- **THEN** Needs attention says there is nothing to look at
- **AND** the program's Initiatives table is unchanged

### Requirement: A team dashboard's attention band lists cards

On a team board, the Needs attention band SHALL remain a separate review list of cards, and the Initiatives table SHALL remain a separate reading.

#### Scenario: A team dashboard opens

- **WHEN** a person opens a team board's dashboard
- **THEN** the attention band lists the cards it found
- **AND** the Initiatives table remains a separate reading

### Requirement: A coordination dashboard does not read a cards flow

A program or portfolio dashboard SHALL NOT render the Time in column card columns, even when an empty cards flow exists in the data. It SHALL say where the cards live. A team dashboard SHALL keep its card-column reading, including empty columns.

#### Scenario: A program dashboard

- **WHEN** a person opens a program board's dashboard
- **THEN** it does not show the Time in column card columns
- **AND** it says the cards live on the team boards the program links

#### Scenario: A portfolio dashboard

- **WHEN** a person opens a portfolio board's dashboard
- **THEN** it does not show the Time in column card columns
- **AND** it says the cards live on the team boards beneath it

#### Scenario: A team dashboard

- **WHEN** a person opens a team board's dashboard
- **THEN** its Time in column section still shows the cards-per-column reading
- **AND** an empty column is a real zero

### Requirement: A program dashboard summarises linked work

A program dashboard SHALL show a **Linked work** card for each active board the program links. Each card SHALL name the board, show its initiatives' derived status counts and how many are open. It SHALL NOT show an attention count. Choosing a card SHALL open that board.

#### Scenario: A program links team boards

- **WHEN** a person opens a program board's dashboard
- **THEN** Linked work has one card per linked board
- **AND** each card shows that board's open initiatives and status counts
- **AND** the card does not show an attention count
- **AND** choosing a card opens the board

#### Scenario: A linked board has no initiatives

- **WHEN** a linked board has no initiatives
- **THEN** its card says it has none rather than inventing work

### Requirement: An initiative row shows its category

An initiative row SHALL show its board's **Category** when one is set, in both the tracked
Initiatives table and the linked Needs attention list. It SHALL NOT repeat the generic
**Initiative** type. When no category is set, no category badge is drawn.

#### Scenario: A category is set

- **WHEN** an initiative carries a Workstream category
- **THEN** its row shows the Workstream badge

#### Scenario: No category is set

- **WHEN** an initiative has no category
- **THEN** its row draws no category badge
- **AND** the section and, for linked work, the board name distinguish it

### Requirement: Initiative Health and the drawer carry the same warnings

The dashboard's **Health** column SHALL show every warning the initiative's side drawer shows,
including the initiative's own **Blocked**, **Overdue**, **Due soon**, **Late start** and **Due
before target** warnings alongside the rollup findings about the work below. The label, reason and
tone SHALL match, and own warnings SHALL count toward the Health level. A completed or archived
initiative SHALL carry no own warning.

#### Scenario: A past target start on a not-started initiative

- **WHEN** a Backlog or Not Started initiative has a target start date before today
- **THEN** its Health column shows **Late start**
- **AND** its drawer shows the same **Late start** warning

#### Scenario: An initiative's own due date

- **WHEN** an initiative is past its due date or due within a week
- **THEN** Health shows **Overdue** or **Due soon** respectively
- **AND** the drawer carries the same warning

#### Scenario: The drawer and Health agree

- **WHEN** a person compares every warning in an initiative's drawer with its Health column
- **THEN** the same labels appear in both, with the own blocker shown in the drawer as its blocked
  callout and in Health as **Blocked**

#### Scenario: A completed initiative

- **WHEN** an initiative is Done or archived
- **THEN** its own overdue, due-soon, late-start and due-before-target warnings are not raised

### Requirement: Attention tile labels stay on one line

In the dashboard's Needs attention band, every signal tile label SHALL stay on one line within its
tile, including **Late sub-task** at the nine-column width, so all counts align on the same row.
The narrow three-per-row layout SHALL keep equal tile widths.

#### Scenario: Nine tiles on one row

- **WHEN** a dashboard renders the Needs attention band at its nine-column width
- **THEN** every tile label, including **Late sub-task**, fits on one line inside its tile
- **AND** every tile count sits at the same vertical position

### Requirement: A team dashboard has no explanatory filler under its section headers

A team board's dashboard SHALL show the Time in column, Needs attention and Initiatives headings
without an explanatory paragraph under them. Coordination dashboard headings keep their explanatory
copy.

#### Scenario: A team dashboard opens

- **WHEN** a person opens a team board's dashboard
- **THEN** Time in column, Needs attention and Initiatives are visible headings
- **AND** no Cards per column, Every initiative this board reads or Unfinished work sentence sits under them

### Requirement: Dependents are not an initiative warning

Items that depend on an initiative SHALL NOT raise a warning on that initiative. The dependency
SHALL be read from the items that wait on it and in Connections.

#### Scenario: Another item depends on the initiative

- **WHEN** another item depends on an initiative
- **THEN** the initiative raises no warning for it in Health or its drawer
- **AND** the dependent item still reads its own waiting state while the initiative is unfinished

### Requirement: An initiative health reason names a single card below

When an initiative health flag names exactly one item below it — blocked, waiting, overdue, due
before target, cancelled, unowned, late start, ending later or still in Backlog — the reason SHALL
name that item's title. It SHALL name blockers for waiting, the blocker reason for blocked, and the
relevant dates for overdue or due before target. Labels, counts, tones and `items` SHALL stay
unchanged; several items SHALL keep count wording.

#### Scenario: One card below is waiting

- **WHEN** one card below an initiative waits on an open card called Gate
- **THEN** the initiative's waiting reason names both the waiting card and `“Gate” — not done yet`

#### Scenario: One card below is blocked

- **WHEN** one card below is blocked with the reason "waiting on legal"
- **THEN** the blocked reason names that card and the blocker reason
- **AND** the badge still reads **1 blocked**

#### Scenario: One card below was cancelled

- **WHEN** one delivery card below an initiative is cancelled
- **THEN** the health badge reads **1 cancelled** and the reason names that card

#### Scenario: Several cards below wait

- **WHEN** two cards below wait on open work
- **THEN** the reason keeps the count wording and the `items` list names both cards

#### Scenario: One item below is overdue or due before target

- **WHEN** one item below is past its due date or due before its target plan
- **THEN** the reason names that item and its relevant dates
- **AND** the badge reads **1 overdue** or **1 due before target**

### Requirement: Overdue and due-before-target promises roll up from work below

`initiativeHealth` SHALL raise `overdue` (risk) for open descendants below whose due date has
passed and `dueBeforeTarget` (watch) for open descendants below whose due date precedes their own
target plan. Labels SHALL be `1 overdue`/`N overdue` and `1 due before target`/`N due before
target`, with `items` and single-item `refs`. Resolved or archived work SHALL not raise them, and
both SHALL clear when the date moves, the plan aligns or the item finishes.

#### Scenario: A child's overdue warning rolls up

- **WHEN** a child initiative or card below is past its due date
- **THEN** the parent's drawer and Health column show **N overdue** as a risk
- **AND** a single overdue item is named with its due date

#### Scenario: A child's due-before-target warning rolls up

- **WHEN** a child initiative or card below has a due date before its target plan
- **THEN** the parent's drawer and Health column show **N due before target** as a watch
- **AND** a single item is named with its dates

#### Scenario: A card already carries the warning

- **WHEN** a card already shows its own overdue or due-before-target warning
- **THEN** its drawer does not repeat the parent's rollup for that rule
- **AND** the parent initiative still shows its rolled-up count

### Requirement: Dashboard reads delivery work only

The Dashboard SHALL read only delivery work on the board. Discovery options, their dates, assignments, blockers and abandonments SHALL NOT appear in its initiatives table, attention tiles, review list, warnings, health readings or counts.

#### Scenario: A blocked discovery option

- **WHEN** an option in Explore is blocked and overdue
- **THEN** the Dashboard shows no row, attention signal or warning for it

#### Scenario: Discovery discarded

- **WHEN** an option is discarded from discovery
- **THEN** the Dashboard counts and health readings are unchanged

#### Scenario: Delivery health still counts

- **WHEN** a committed delivery card is blocked
- **THEN** the Dashboard shows its attention signal and health reading as before

### Requirement: A team dashboard's Time in column reads Discovery and card flows

A team board's **Time in column** SHALL list its own Discovery flow and each cards flow, one group
per flow, with exactly one cell per top-level column filling the row. Each cell SHALL show live
count, oldest age and median age, calling discovery work **options** and delivery work **cards**.
The Discovery group SHALL summarise open options, ready-to-commit options and the oldest option.
Initiatives, Needs attention, health and delivery rollups SHALL stay delivery-only.

#### Scenario: Three columns fill the row

- **WHEN** a team board renders a cards flow with Committed, In Progress and Done columns
- **THEN** the three cells fill the row with no empty filler cell
- **AND** each cell shows its card count, oldest age and median age

#### Scenario: Discovery is read beside delivery

- **WHEN** a team board's dashboard renders Time in column
- **THEN** a Discovery group lists Ideas, Explore and Ready to commit with option counts and ages
- **AND** the group summarises open options, options ready to commit and the oldest option
- **AND** the Initiatives table, Needs attention and health do not count discovery options as delivery work
