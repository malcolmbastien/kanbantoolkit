# initiative-hierarchy Specification

## Purpose

Defines the one hierarchy position an initiative can occupy: a root that serves an objective, a child that inherits one, or neither — never both.

## Requirements

### Requirement: A mapped initiative stays a root

An initiative mapped to an objective SHALL NOT be given a parent initiative.

#### Scenario: The drawer refuses a mapped initiative

- **WHEN** a person opens Overview for an initiative that serves an objective and expands Details
- **THEN** the Parent field names that objective with its period and board
- **AND** initiatives in the selector are disabled with a reason to choose No parent first

#### Scenario: The card menu does not start a dead pick

- **WHEN** a person opens the card menu for a mapped initiative
- **THEN** it names the objective that keeps the initiative at the top
- **AND** it does not offer `Set parent…`

#### Scenario: The store refuses the write

- **WHEN** a mapped initiative is asked to roll up under another initiative by any path
- **THEN** the parent is not changed
- **AND** the refusal names the objective and the way to resolve it

### Requirement: Clearing the objective enables a parent

An initiative that no longer serves an objective SHALL be eligible for a parent, subject to the other hierarchy rules.

#### Scenario: Clearing the objective

- **WHEN** a person chooses No parent in a mapped initiative's Overview Parent selector
- **THEN** its objective clears and the Parent field reads Choose a parent
- **AND** initiatives in the selector become selectable

### Requirement: A nested initiative does not also serve an objective

An initiative with a parent SHALL inherit its parent's objective through the decomposition and
SHALL NOT be mapped separately. Its Relationships tab SHALL NOT offer an objective picker or an
empty **Strategic impact** notice. When its chain serves an objective, the **Rolls up to** table
SHALL show that inherited objective as a read-only link; with no mapped ancestor, the objective
row is omitted and any chain stands alone under the same heading.

#### Scenario: A nested initiative in the Strategic impact section

- **WHEN** a person reads the Relationships tab of a nested initiative whose root serves an objective
- **THEN** the Rolls up to table shows that inherited objective as a link to its portfolio board
- **AND** it offers no objective picker and no empty Strategic impact notice

#### Scenario: Nested initiative with no objective

- **WHEN** a person reads the Relationships tab of a nested initiative whose chain serves no objective
- **THEN** no objective row or Strategic impact section is drawn
- **AND** any parent chain stands alone under the Rolls up to heading

### Requirement: An objective on a card's chain opens its portfolio board

When a card or initiative serves an objective, its card in **Relationships → Rolls up to** SHALL
open a portfolio board at that objective: the current portfolio board if on one, else the first
active portfolio board. The drawer SHALL close and the objective SHALL be brought into view. With
no portfolio board, the card SHALL remain non-actionable and say objectives live on a portfolio
board.

#### Scenario: From a team or program board

- **WHEN** a person opens a mapped initiative or a card beneath it and chooses its objective card
- **THEN** the portfolio board loads and its strategy map brings that objective into view
- **AND** the side drawer is closed

#### Scenario: Already on a portfolio board

- **WHEN** the reader is already on a portfolio board and chooses the objective card
- **THEN** the board stays in place and scrolls to that objective

#### Scenario: No portfolio board exists

- **WHEN** the workspace has no portfolio board
- **THEN** the objective card is not actionable and says objectives live on a portfolio board

### Requirement: A parent pick chooses among every visible initiative it can attach to

While a parent pick is active, every visible active initiative that `canSetParent` accepts SHALL
be a choice, whether it sits in the viewed board's own initiatives flow or in a linked band on a
programme board. The current parent and any initiative the rule refuses SHALL stay receded, and
clicking one SHALL leave the mode open. Clicking a valid initiative SHALL form the edge, close the
pick and open no drawer.

#### Scenario: A programme board's own initiative chooses a linked band's initiative

- **WHEN** a person starts Set parent on a programme board's own initiative and clicks an
  initiative in a linked band that the rule accepts
- **THEN** the band's initiative is lit, the click sets the parent, and the pick closes
- **AND** the source card says what it rolls up to and no drawer opens

#### Scenario: A band's initiative chooses another band's initiative

- **WHEN** a person starts Set parent on a band's initiative on a programme board and clicks an
  initiative in another linked band that the rule accepts
- **THEN** that initiative is a usable parent and clicking it sets the parent

### Requirement: Pick modes suppress the card context menu

While a parent pick or a child pick is active, activating the card context menu SHALL NOT open it,
including from a valid candidate for the pick. The mode SHALL remain active and no drawer SHALL
open. Once the pick ends by choosing a target, pressing Escape or pressing Cancel, the card
context menu SHALL open normally again.

#### Scenario: Right-clicking during Set parent

- **WHEN** a parent pick is active and a person right-clicks a lit candidate initiative or card
- **THEN** no card menu opens and the pick stays active
- **AND** after choosing the parent, right-clicking opens the menu again

#### Scenario: Right-clicking during Connect a card

- **WHEN** a child pick is active and a person right-clicks a lit candidate card
- **THEN** no card menu opens and the pick stays active
- **AND** Escape ends the pick and right-clicking opens the menu again

### Requirement: Only an initiative breaks down into items

In the card drawer's **Relationships** tab, a card SHALL NOT show a **Breaks down into** section,
because a parent must always be an initiative and a card can never have children. The card keeps
its parent chain, dependencies and card mentions. An initiative with nothing below it keeps the
empty **Breaks down into** section, saying nothing sits there yet.

#### Scenario: A card's Relationships tab

- **WHEN** a person opens a card's **Relationships** tab
- **THEN** the tab shows the parent chain, dependencies and card mentions
- **AND** it shows no **Breaks down into** heading or empty child message

#### Scenario: An initiative with nothing below it

- **WHEN** a person opens the **Relationships** tab of an initiative with no children
- **THEN** **Breaks down into** announces that nothing sits under it yet

### Requirement: Relationships leads with the connected objective

The **Relationships** tab SHALL show a connected objective as one rounded **Rolls up to** table:
an indigo target row labelled **Objective** with title, period and portfolio board, then the
ancestor chain rows in the same table, each naming its issue type and category. A root initiative
keeps its key results and progress; a card or nested initiative shows an inherited objective as a
link. With no objective, the chain alone stands under the same **Rolls up to** heading.

#### Scenario: A card with an inherited objective

- **WHEN** a person opens Relationships for a card beneath a mapped initiative
- **THEN** one Rolls up to table holds the labelled objective row followed by the chain rows, beginning with the mapped initiative
- **AND** each chain row names its issue type and category
- **AND** the table draws one Rolls up to heading
- **AND** choosing the objective row opens that objective on the portfolio board

#### Scenario: A nested initiative with no mapped ancestor

- **WHEN** a person opens Relationships for a nested initiative whose chain serves no objective
- **THEN** no objective row or table is drawn
- **AND** the chain stands alone under the Rolls up to heading

#### Scenario: No objective dropdown

- **WHEN** a person opens Relationships for any item
- **THEN** no Choose an objective or Change objective control is drawn there

### Requirement: Relationships uses badges instead of decorative dots

The **Relationships** tab SHALL NOT draw leading decorative dots on objective-chain rows,
**Breaks down into** child rows or dependency/mention rows. **Breaks down into** SHALL be one
flat list of direct children in stage order without stage sub-sections. Every child row SHALL put
its title above its issue type and category, matching the chain and objective rows, and SHALL show a
current-status badge at the right. Dependency and mention rows SHALL keep their status badge.

#### Scenario: The direct children list

- **WHEN** a person opens Relationships for an initiative with direct children
- **THEN** the children form one flat list in stage order with no stage sub-sections
- **AND** each row puts its title above its issue type and category
- **AND** each row shows its current-status badge at the right
- **AND** no leading dot is drawn on the row

#### Scenario: The objective chain and dependency rows

- **WHEN** a person reads the Rolls up to chain or a dependency row
- **THEN** no leading dot is drawn
- **AND** dependency rows keep their status badge

### Requirement: The roll-up chain reads upward and leaves None type blank

In the **Rolls up to** chain, each row SHALL show a subtle, aria-hidden upward
chevron and connecting rail marking the parent-child climb toward the root. When the current
item's type is the built-in None, its chain row SHALL omit the type line rather than printing
**None**. The decoration SHALL NOT change clickable ancestor rows, board chips or chain text.

#### Scenario: A chain of ancestors and the current item

- **WHEN** a person opens Relationships for an item with a parent
- **THEN** every chain row shows an upward chevron with a rail between consecutive rows
- **AND** the current item's row shows its title

#### Scenario: The current item has type None

- **WHEN** the current card's type is None and Relationships is shown
- **THEN** its chain row leaves the type line blank
- **AND** no None label is printed in that row

### Requirement: Overview puts the Parent selector below Priority

When the Overview **Details** are expanded, the card drawer's **Overview** SHALL place a **Parent**
field directly below the Priority/Type row in the properties grid. It SHALL render a dropdown
selector naming the current parent initiative or objective with its metadata, or **Choose a
parent** when none is set.

#### Scenario: A card or initiative with a parent

- **WHEN** a person opens Overview for an item with a parent and expands Details
- **THEN** the Parent field sits below Priority
- **AND** its selector names the parent initiative with its category and board

#### Scenario: A mapped initiative

- **WHEN** a person opens Overview for an initiative that serves an objective and expands Details
- **THEN** the Parent selector names that objective with its period and board

### Requirement: The Parent selector unifies initiatives and objectives

The Overview Parent selector SHALL be a searchable dropdown. An initiative's selector groups
**Objectives** and **Initiatives**; a card's lists **Initiatives** only, with no Objectives group,
because a card cannot serve an objective. Options SHALL name what they are and where they live.
**No parent** clears the choice; invalid choices stay listed, disabled with the reason, and
selecting an objective or initiative sets that relationship.

#### Scenario: Reading the choices

- **WHEN** a person opens the Parent selector for an initiative
- **THEN** Objectives and Initiatives each have a group
- **AND** each option states what it is and where it lives
- **AND** No parent is offered

#### Scenario: A card's choices

- **WHEN** a person opens the Parent selector for a card
- **THEN** no Objectives group or objective option is shown
- **AND** the Initiatives group and No parent remain

#### Scenario: An invalid choice

- **WHEN** the item is a mapped root initiative
- **THEN** initiatives are disabled with the reason to choose No parent first

#### Scenario: Selecting either target

- **WHEN** a root initiative chooses an objective and later an initiative (after No parent)
- **THEN** the objective sets Rolls up to and the initiative sets the decomposition parent

### Requirement: A parented item shows its parent once and aligns board links

With a parent, **Relationships** SHALL show it only as the last ancestor row of the chain, with
no separate **Parent** section or parent-edit controls there. Every board link in the **Rolls up
to** table — the objective row's and each ancestor row's — SHALL end at the same right edge.
Changing a parent or objective happens in the Overview **Parent** selector.

#### Scenario: A parented card

- **WHEN** a person opens Relationships for a card or nested initiative with a parent
- **THEN** the parent appears once in the ancestor chain
- **AND** no Parent heading or Change parent control is drawn
- **AND** all board links in the table — objective and ancestors — end at the same right edge

### Requirement: Relationship rows name their types and categories

In **Relationships**, the objective row SHALL label itself **Objective · period**, and every
**Rolls up to** chain row SHALL name its issue type and category beneath its title, matching the
direct parent row.

#### Scenario: Reading the objective and chain rows

- **WHEN** a person opens Relationships for an item whose chain serves an objective
- **THEN** the objective row reads **Objective · period**
- **AND** each chain row names its issue type and category beneath the title

### Requirement: An initiative's Relationships tab lists everyone involved

An initiative's **Relationships** tab SHALL show an **Everyone involved** section directly after
**Breaks down into** as one plain aggregate list, with no map, graph or view toggle. It SHALL list
each person assigned to the initiative or to any work below it once, with their assigned work
beneath their name. The list SHALL NOT label people as Direct or Via cards. A card SHALL NOT show
the section.

#### Scenario: Direct and indirect people in one list

- **WHEN** a person opens **Relationships** on an initiative with people assigned to it directly and
  people assigned to cards below it
- **THEN** **Everyone involved** follows **Breaks down into**
- **AND** each person appears once with their assigned work beneath their name
- **AND** no Direct or Via cards qualifier is shown
- **AND** the section draws no map, graph or view toggle

#### Scenario: A person is both direct and on work below

- **WHEN** a person is assigned to the initiative itself and to a card below it
- **THEN** that person appears once with the card beneath their name
- **AND** no Direct or Via cards qualifier is shown

#### Scenario: A card has no such section

- **WHEN** a person opens **Relationships** on a card
- **THEN** no **Everyone involved** section is drawn

### Requirement: Everyone involved gathers unassigned leaf work under Unassigned

Leaf work below an initiative with no assignee SHALL appear under **Unassigned** in **Everyone
involved**. An unassigned nested initiative whose work below has owners SHALL NOT itself be listed
as unassigned. When nobody is assigned directly or below, the section SHALL say nobody is assigned
yet.

#### Scenario: Work below with nobody assigned

- **WHEN** a leaf work item below the initiative has no assignee
- **THEN** it appears under **Unassigned**
- **AND** an unassigned nested initiative that has assigned work below it is not listed as unassigned

#### Scenario: Nobody is involved

- **WHEN** an initiative has no direct assignees and nothing below it has an assignee
- **THEN** the section says nobody is assigned to the initiative or the work below it yet

### Requirement: Progress below shows only the progress detail

In an initiative's **Relationships** tab, **Progress below** SHALL show only the detailed
progress reading: the percentage, the `done of total` count, the four stage counts and the bar. It
SHALL NOT render an item-count line, Waiting/Working/Finished line, risk/warning chips, filter
group or All children control. **Planned dates** SHALL follow **Progress below**, before **Breaks
down into**, which SHALL list every direct child in stage order; **Everyone involved** SHALL
follow the children.

#### Scenario: Reading Progress below

- **WHEN** a person opens Relationships for an initiative whose work carries risks
- **THEN** Progress below shows the percentage, done-of-total, four stage counts and bar
- **AND** no separate items-below line, Waiting/Working/Finished line, risk chips or filter group appear there
- **AND** every direct child is listed under Breaks down into without needing a reset

#### Scenario: The order below Progress below

- **WHEN** a person reads an initiative's Relationships tab
- **THEN** Planned dates follows Progress below and sits above Breaks down into
- **AND** Everyone involved follows the children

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

### Requirement: Portfolio mapping explains ineligible candidates

The objective mapping picker SHALL explain that nested initiatives inherit their parent’s
objective. A search matching a nested initiative SHALL show it disabled with **Nested under
&lt;root&gt; — map &lt;root&gt; instead**; archived and already-mapped matches SHALL appear
disabled with their reason.

#### Scenario: Explaining a nested match

- **WHEN** the search names a nested initiative
- **THEN** it appears disabled with **Nested under &lt;root&gt; — map &lt;root&gt; instead**
- **AND** it cannot be chosen from the picker

### Requirement: Read-mode objective mapping shows mapped work only in its mapped initiative list

While reading a portfolio, mapped initiatives SHALL be read in the focused objective's mapped
initiative rows beneath the **Map an initiative** control and its mapped count. A secondary pill
list of mapped initiative titles SHALL NOT sit beside the control.

#### Scenario: No secondary mapped-initiative list

- **WHEN** an objective has mapped initiatives while reading the portfolio
- **THEN** the mapped count and the objective's mapped initiative rows below show that work
- **AND** no pill list of mapped initiative titles is drawn beside **Map an initiative**

### Requirement: Edit objectives is a Save or Cancel draft

Choosing **Edit objectives** SHALL open a non-persisted draft in place on the main board, with
**Save** and **Cancel** in the secondary bar (Save disabled until changed). Save commits; Cancel or
Escape discards. The summary, period picker, rail and focused panel stay visible, no separate editor
surface opens, the Periods action is hidden, and board switches are refused while drafting.

#### Scenario: Entering and leaving the objective editor

- **WHEN** a person opens **Edit objectives**
- **THEN** the board stays in the main UI with Save disabled until a change and Cancel offered in the secondary bar
- **AND** no separate editor dialog or full-screen surface appears
- **AND** the period summary, its period picker, the Objectives rail and the focused panel remain visible
- **AND** the Add objective bar appears while the editing fields stay compact rather than spanning the window

#### Scenario: Saving and cancelling the draft

- **WHEN** a person edits objectives or key results and clicks **Save**
- **THEN** the changes commit and the board returns to reading
- **WHEN** they instead click **Cancel** or press Escape
- **THEN** the changes are discarded, the board returns to reading and the previous objective values show
- **AND** switching boards while the draft is open is refused

#### Scenario: Editing a period while reading

- **WHEN** a writer manages a period from the Periods window while the portfolio board is reading
- **THEN** the period’s name and window can be saved or its empty row removed without entering Edit objectives
- **AND** **Cancel** leaves the period unchanged
- **AND** the Edit objectives bar offers no period creation, edit or delete controls

### Requirement: Portfolio periods are managed in the Periods window

A writer SHALL manage periods in a separate **Periods** dialog opened from the secondary bar beside
**Edit objectives** while reading, without entering Edit objectives. The dialog SHALL list periods
by name, phase, window and committed objective count, offering **New period**, inline
**Edit period**, and **Delete period** visible on every row. **Delete period** SHALL be disabled
with a reason while objectives are committed. The Add objective bar SHALL show no objective cap or
over-limit warning.

#### Scenario: Creating and choosing periods while reading

- **WHEN** a writer opens **Periods**, clicks **New period**, names it and sets its window
- **THEN** the period is created without entering Edit objectives
- **AND** the read summary’s period picker switches between periods on the board

#### Scenario: Editing and deleting empty periods while reading

- **WHEN** a writer clicks **Edit period** or **Delete period** for an empty period in the Periods window
- **THEN** its name and window can be saved or the period removed without opening Edit objectives
- **AND** **Cancel** leaves an edit unchanged

#### Scenario: Delete period stays visible with a reason

- **WHEN** a period has committed objectives
- **THEN** its **Delete period** action stays visible and disabled
- **AND** the row says how many objectives are committed so the writer knows why

#### Scenario: No objective commitment limit

- **WHEN** a person opens Edit objectives or puts many objectives in one period
- **THEN** no objective cap counter or over-limit warning is shown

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

### Requirement: Portfolio period picker shows names above dates

The period summary SHALL use a wide period picker whose trigger and options show the period name
above its dates, unobstructed. The focus label SHALL sit directly above the picker on the same
left edge, with no fixed-width gap beside it, and the picker SHALL keep its horizontal position
when the selected period changes. The picker SHALL switch the displayed period while reading and
while **Edit objectives** is open; the Add objective bar SHALL NOT duplicate it or offer period
controls.

#### Scenario: Picker names and dates are unobstructed

- **WHEN** a person opens the period picker on the read-mode portfolio summary
- **THEN** the trigger shows the selected period’s name on one line and its dates on another
- **AND** every option shows its name above its dates without clipping
- **AND** choosing an option switches the displayed period

#### Scenario: Period picker keeps its position

- **WHEN** a person picks another period in the summary's period picker
- **THEN** the focus label stays directly above the picker at the same left edge
- **AND** the picker keeps the same horizontal position even though the focus label text changes

#### Scenario: Editing objectives keeps only the picker

- **WHEN** a writer opens Edit objectives
- **THEN** the period summary's period picker remains visible and switches the objective set being edited
- **AND** a new objective joins the selected period without a second period picker in the Add objective bar
- **AND** New period, Edit period and Delete period are not on the board or Add objective bar

### Requirement: Portfolio reads one objective set per period

Every objective SHALL belong to exactly one period through `Objective.periodId`. The period
selected in the read summary's picker SHALL drive the **Objectives** rail, the focused objective
detail and the strategy map, which SHALL show only that period's objectives. In **Edit
objectives**, the same selected period SHALL show only that period's objective set for editing. A
period with no objectives SHALL name itself in the empty state.

#### Scenario: Switching periods changes the objective set

- **WHEN** a portfolio has objectives in several periods and a person chooses another period
- **THEN** the summary, **Objectives** rail and focused objective detail show only the newly selected period's objectives
- **AND** the previous period's objectives are no longer drawn

#### Scenario: Editing shows the selected period's set

- **WHEN** a writer opens **Edit objectives**
- **THEN** only the selected period's objective set is editable in the rail and focused panel
- **AND** changing the summary period picker switches the visible objective set

#### Scenario: An empty period

- **WHEN** the selected period has no objectives
- **THEN** the rail and focused detail draw no objective cards or rows
- **AND** the empty state names the selected period

### Requirement: Objective cards move and copy objectives between periods

In **Edit objectives**, each objective card SHALL offer a period picker that moves it to another
existing period, appended to that period's order while keeping its id, key results and attribution.
When a later period exists, **Copy to next period** SHALL create a new objective in that next period
with copied title, description and key results but no attribution. Both actions SHALL participate in
the draft's **Save**/**Cancel**.

#### Scenario: Moving an objective to another period

- **WHEN** a writer chooses another period in an objective card's period picker
- **THEN** the objective leaves the current period's set and appears in the target period's set
- **AND** its key results and mapped initiatives remain with it

#### Scenario: Copying an objective into the next period

- **WHEN** a writer chooses **Copy to next period** on an objective
- **THEN** a new objective appears in the next chronological period with copied key results
- **AND** mapped initiatives stay with the original objective
- **AND** the copy can be edited, saved or discarded with the draft

### Requirement: Portfolio board uses a master-detail objective inspector

Below the period summary, the selected period's objectives SHALL form a master-detail inspector
with no Portfolio at a glance table. A left **Objectives** rail shows each objective uniformly
with title, health pill, a full-width segmented stage bar, `percent% · done/total done` and a
bordered initiative-count pill, without a Mapped initiatives line. The right renders one focused
detail panel focused by rail selection. Narrow windows stack rail above detail.

#### Scenario: Uniform objective rail

- **WHEN** a portfolio period contains several objectives
- **THEN** every rail item has the same compact height
- **AND** each shows its objective title, health pill, full-width segmented stage progress bar and `percent% · done/total done` opposite a bordered initiative count pill
- **AND** no rail item draws a Mapped initiatives line

#### Scenario: No duplicate glance table

- **WHEN** a person opens a portfolio board
- **THEN** the board shows the period summary and master-detail inspector
- **AND** no separate Portfolio at a glance table or coverage grid is drawn

#### Scenario: Selecting an objective focuses its detail

- **WHEN** a person selects a different objective in the rail
- **THEN** the right detail panel shows only that objective's key results and mapped initiatives
- **AND** the selected rail item is marked pressed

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

### Requirement: Objective rail shows the derived reading and focused detail leads with static information

The Objectives rail SHALL carry each objective's health pill, segmented stage progress bar
(`done/in-progress/not-started/backlog`), `percent% · done/total done` and initiative count. The
focused detail SHALL lead with static information as cards — Description with Show more for long
text and Key results with statement tiles — then mapped initiatives; it SHALL NOT repeat Health or
Progress cards or draw a warning callout.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its rail item shows its health level, segmented progress bar and `percent% · done/total done`
- **AND** the focused detail draws no Health tile, detailed Progress card or warning callout

#### Scenario: Static information leads the focused detail

- **WHEN** a person reads a focused objective detail with description and key results
- **THEN** the Description and Key results cards sit side by side with equal height
- **AND** the Description card shows a Show more toggle when long and toggles to Show less
- **AND** Key results shows statement tiles with trailing `%` or `pp` targets as badges, without a counter or period-target label

#### Scenario: An objective without a description

- **WHEN** an objective has key results but no description
- **THEN** the Key results card spans the full static width with statements tiled horizontally
- **AND** no Description card is drawn

#### Scenario: Only description exists

- **WHEN** an objective has a description but no key results
- **THEN** the Description card spans the full static width and no Key results card is drawn

#### Scenario: Neither description nor key results exists

- **WHEN** an objective has neither description nor key results
- **THEN** no static cards or empty placeholder are drawn
- **AND** mapped initiatives still follow directly

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** its rail item shows **At risk** and the mapped initiative row shows its warning count
- **AND** expanding that row names the specific issue and warning rule behind it

#### Scenario: An objective with no mapping

- **WHEN** no initiative is mapped to an objective
- **THEN** its rail item shows **No coverage** and **No mapped work**
- **AND** its focused detail draws no Health tile, Progress card, warning callout or progress bar
- **AND** it says that no initiative is mapped to it

#### Scenario: An objective card is a mini dashboard

- **WHEN** a person reads a selected objective's detail panel on a wide portfolio board
- **THEN** the static cards lead, then the mapped initiative rows and mapping picker
- **AND** no Health tile, detailed Progress card or warning callout is drawn

### Requirement: Edit objectives edits in place without an objective status

**Edit objectives** SHALL edit the selected objective in place in the focused panel with the
summary, picker, rail and panel visible and an Add objective bar. Each objective shows Objective
name, Description and Key results fields, a top-right group of **Move up**, **Move down** and rose
**Delete** buttons, plus period options; it carries no status field or Status picker. No reading
tiles, mapping, mapped initiatives, flows or card headers appear, and no dialog opens.

#### Scenario: Only objective fields are shown

- **WHEN** a writer opens **Edit objectives**
- **THEN** the selected objective's focused panel shows Objective name, Description and Key results fields
- **AND** no Status picker or objective status chip is drawn
- **AND** no reading health/progress tiles, warning callout, mapped initiative details, mapping control, initiative flow or objective card header is drawn while editing
- **AND** no editor dialog or full-screen surface opens

#### Scenario: Clear top-right edit controls

- **WHEN** a writer reads the editing objective card on a wide window
- **THEN** a bordered control group in the top right shows labelled **Move up** and **Move down** buttons
- **AND** a separate **Delete** button wears a rose/red-tinted treatment
- **AND** on a narrow window the controls keep their accessible names while showing icons alone

#### Scenario: Selecting and adding objectives while editing

- **WHEN** a writer selects a different rail item or adds a new objective
- **THEN** the focused panel shows that objective's editable fields
- **AND** a newly added objective appears in the rail for the selected period and becomes the focused draft

#### Scenario: Period move/copy stays tucked away

- **WHEN** a writer opens an objective's period-options disclosure
- **THEN** the period picker and Copy to next period action appear
- **AND** they remain part of the objective draft until Save or Cancel

### Requirement: Planned dates carries no dated-count summary

In an initiative's **Relationships** tab, the **Planned dates** heading SHALL carry no
"of dated" count summary beside it. The plan table beneath it SHALL remain the one place the
planned and actual dates are read.

#### Scenario: Reading the Planned dates heading

- **WHEN** a person opens Relationships for an initiative with children
- **THEN** the Planned dates heading shows only its label
- **AND** no "N of M dated" summary is drawn beside it

### Requirement: Relationships does not list board placements

The side drawer's **Relationships** tab SHALL NOT draw an **On these boards** section or list the
item's placements and cells.

#### Scenario: Reading the end of Relationships

- **WHEN** a person opens the Relationships tab for an item
- **THEN** no On these boards heading or placement list is drawn

### Requirement: Work below with warnings rows align and stay compact

Expanded **Work below with warnings** rows SHALL align warning labels, issue titles and any origin column and stay compact. Each title SHALL link to its origin board, with no separate Open in board action. A shared origin appears once in the section heading only when different from the mapped initiative's origin; mixed-board rows keep a per-row origin. Headings and titles are body size; chips and origins meta. Coarse-pointer issue links SHALL be at least 24px tall.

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

#### Scenario: Warning links on a phone

- **WHEN** a person reads an expanded warning row on a coarse pointer
- **THEN** each issue link is at least 24px tall

### Requirement: Portfolio board typography uses weight and size hierarchy

Portfolio board text SHALL be heavy and stepped by size: the focused objective title at heading
size, rail titles at title size, mapped-initiative titles at body size, with medium-weight body
prose and bold meta labels and chips. The period summary's time reading and health counts SHALL be
bold.

#### Scenario: Reading the portfolio board hierarchy

- **WHEN** a person opens a portfolio board with an objective and mapped initiatives
- **THEN** the focused objective title is 18px bold, the rail title 15px bold, and the mapped-initiative title 13px bold
- **AND** body prose is 13px medium while meta labels stay bold

### Requirement: Portfolio period summary names the focus period and time

At the top of the portfolio board SHALL sit a period summary for the focused period (running
first, else nearest upcoming, most recent past or undated). Identity, phase, time reading and
elapsed bar sit on the left; the card carries no objective-health dashboard. It omits objective,
key-result and mapped-initiative counts, which live below.

#### Scenario: The current period shows time left

- **WHEN** a period's window contains today
- **THEN** the top summary names it as the current period with **Active**
- **AND** it shows the days left and the elapsed share of the window in a short bar
- **AND** it carries no Objective health dashboard

#### Scenario: Past, active and future periods are distinguished

- **WHEN** a portfolio has periods before, containing and after today
- **THEN** choosing each one in the period picker shows **Past**, **Active** and **Upcoming** respectively
- **AND** each shows its own time reading such as ended days ago, days left or starts in days

#### Scenario: No active period

- **WHEN** no period contains today
- **THEN** the summary reads the nearest upcoming period if one exists, else the most recently ended, else the undated period
- **AND** the summary’s wording matches that period’s phase

### Requirement: Objective health sits above the Objectives rail

Four separate Objective health tiles — On track, Watch, At risk, No coverage, each with a count
and status tone — SHALL sit at the top of the left Objectives rail, above the Objectives heading
and list, not on the period card or over the selected detail card.

#### Scenario: Reading objective health on a wide portfolio board

- **WHEN** a person opens a portfolio board with objectives in the selected period
- **THEN** four status tiles sit in the left rail column above the Objectives list
- **AND** the period summary carries no health dashboard
- **AND** the health panel ends left of the focused detail column

### Requirement: A portfolio board opens no card side drawer

A portfolio board SHALL NOT open the card side drawer from any interaction or URL. Mapped
initiative titles SHALL stay read-only text; a warning issue title SHALL be a link that opens the
issue on its origin board with its drawer open there, and the mapped initiative's board-origin
button SHALL do the same for that initiative.

#### Scenario: Reading a portfolio board with item interactions

- **WHEN** a person clicks a mapped initiative title or opens a portfolio URL naming an item
- **THEN** the portfolio board stays visible and no card side drawer opens there
- **AND** clicking a warning issue title or a mapped initiative's board-origin button opens that item on its origin board with its drawer open there

### Requirement: Warning issue titles stay whole in narrow containers

The **Work below with warnings** card SHALL enable its aligned issue-row grid only when the card
itself is at least `44rem` wide. In a narrower container, issue rows SHALL wrap and the issue title
SHALL wrap whole rather than clipping.

#### Scenario: A narrower warning card container

- **WHEN** a person views the expanded Work below with warnings card in a container narrower than `44rem`
- **THEN** the issue row switches to the wrapping layout
- **AND** the issue title stays whole without being clipped

### Requirement: Portfolio surfaces carry no top accent caps

The read-mode focused objective detail card and the read-mode period summary SHALL carry no top
accent cap. They keep their tinted surfaces inside a uniform 1px border with no left-edge accent.
Rail entries stay quiet compact cards, and Edit objectives fields keep plain form chrome.

#### Scenario: Reading portfolio surfaces

- **WHEN** a person opens a portfolio board
- **THEN** neither the focused detail card nor the period summary draws a top accent cap
- **AND** each has the same 1px hairline on all edges with no left accent stripe
- **AND** rail entries and Edit objectives fields draw no card header

#### Scenario: Editing objectives

- **WHEN** a writer opens Edit objectives
- **THEN** the period summary keeps its uniform border with no top cap
- **AND** the objective fields show plain form chrome with no card header

### Requirement: Initiative warnings read separately from connected issue warnings

The expanded warning rollup SHALL split findings into **Initiative warnings** for warnings on the
initiative itself, **Work below with warnings** for specific connected cards, and **General
warnings** for subtree findings that name no issue. Each section SHALL appear only when it has
findings, and the row's warning count SHALL sum all three. All three headings SHALL use the same
normal-case body-size bold style.

#### Scenario: An initiative with its own warning and connected issues

- **WHEN** an initiative has both an own warning and specific connected issues
- **THEN** Initiative warnings shows the own warning above Work below with warnings
- **AND** the own warning is not repeated in the connected issue list
- **AND** the row's warning count matches all findings shown

#### Scenario: Reading a whole-subtree finding

- **WHEN** a person expands an initiative whose only remaining finding names no specific issue
- **THEN** **General warnings** shows the finding as a summary line
- **AND** its heading is normal case at the same body size as the other warning headings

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

### Requirement: Breaks down into child rows link to their items

Every **Breaks down into** child row SHALL be a link to that child. Activating the row or its
title SHALL open the child: in place when it lives on the current board, and on its own board with
its drawer open when it lives elsewhere. A child on another board SHALL show that board as an away
chip with a right arrow.

#### Scenario: Opening a child on the same board

- **WHEN** a person activates a **Breaks down into** child that lives on the board in front of them
- **THEN** that child opens in the drawer in place

#### Scenario: Following a child to another board

- **WHEN** a person activates a **Breaks down into** child that lives on another board
- **THEN** the child's own board opens with that child's drawer open there
- **AND** the row shows that board as an indigo chip with a right arrow
