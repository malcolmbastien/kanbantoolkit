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
empty **Strategic impact** notice. When its chain serves an objective, the **Roll up into** section
SHALL show that inherited objective as a read-only link; with no mapped ancestor, the section
SHALL be omitted.

#### Scenario: A nested initiative in the Strategic impact section

- **WHEN** a person reads the Relationships tab of a nested initiative whose root serves an objective
- **THEN** the Roll up into section shows that inherited objective as a link to its portfolio board
- **AND** it offers no objective picker and no empty Strategic impact notice

#### Scenario: Nested initiative with no objective

- **WHEN** a person reads the Relationships tab of a nested initiative whose chain serves no objective
- **THEN** no Roll up into or Strategic impact section is drawn

### Requirement: An objective on a card's chain opens its portfolio board

When a card or initiative serves an objective, its card in **Relationships → Roll up into** SHALL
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

The **Relationships** tab SHALL show a connected objective as one rounded **Roll up into** table:
an indigo target row labelled **Objective** with title, period and portfolio board, then the
**Rolls up to** chain rows in the same table, each naming its issue type and kind. A root
initiative keeps its key results and progress; a card or nested initiative shows an inherited
objective as a link. With no objective, the chain alone stands as **Rolls up to**.

#### Scenario: A card with an inherited objective

- **WHEN** a person opens Relationships for a card beneath a mapped initiative
- **THEN** one Roll up into table holds the labelled objective row followed by the chain rows, beginning with the mapped initiative
- **AND** each chain row names its issue type and kind
- **AND** no separate Rolls up to heading is drawn
- **AND** choosing the objective row opens that objective on the portfolio board

#### Scenario: A nested initiative with no mapped ancestor

- **WHEN** a person opens Relationships for a nested initiative whose chain serves no objective
- **THEN** no Roll up into section is drawn
- **AND** the chain stands alone as Rolls up to

#### Scenario: No objective dropdown

- **WHEN** a person opens Relationships for any item
- **THEN** no Choose an objective or Change objective control is drawn there

### Requirement: Relationships uses badges instead of decorative dots

The **Relationships** tab SHALL NOT draw leading decorative dots on objective-chain rows,
**Breaks down into** child rows or dependency/mention rows. **Breaks down into** SHALL be one
flat list of direct children in stage order without stage sub-sections. Every child row SHALL put
its title above its issue type and kind, matching the chain and objective rows, and SHALL show a
current-status badge at the right. Dependency and mention rows SHALL keep their status badge.

#### Scenario: The direct children list

- **WHEN** a person opens Relationships for an initiative with direct children
- **THEN** the children form one flat list in stage order with no stage sub-sections
- **AND** each row puts its title above its issue type and kind
- **AND** each row shows its current-status badge at the right
- **AND** no leading dot is drawn on the row

#### Scenario: The objective chain and dependency rows

- **WHEN** a person reads the Rolls up to chain or a dependency row
- **THEN** no leading dot is drawn
- **AND** dependency rows keep their status badge

### Requirement: The roll-up chain reads upward and leaves None type blank

In the **Rolls up to** / **Roll up into** chain, each row SHALL show a subtle, aria-hidden upward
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
- **AND** its selector names the parent initiative with its kind and board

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

#### Scenario: Selecting either kind

- **WHEN** a root initiative chooses an objective and later an initiative (after No parent)
- **THEN** the objective sets Roll up into and the initiative sets the decomposition parent

### Requirement: A parented item shows its parent once and aligns board links

With a parent, **Relationships** SHALL show it only as the last ancestor row of the chain, with
no separate **Parent** section or parent-edit controls there. Every ancestor row's board link
SHALL align at the same right edge. Changing a parent or objective happens in the Overview
**Parent** selector.

#### Scenario: A parented card

- **WHEN** a person opens Relationships for a card or nested initiative with a parent
- **THEN** the parent appears once in the ancestor chain
- **AND** no Parent heading or Change parent control is drawn
- **AND** all ancestor board links end at the same right edge

### Requirement: Relationship rows name their kinds

In **Relationships**, the objective row SHALL label itself **Objective · period**, and every
**Rolls up to** chain row SHALL name its issue type and kind beneath its title, matching the
direct parent row.

#### Scenario: Reading the objective and chain rows

- **WHEN** a person opens Relationships for an item whose chain serves an objective
- **THEN** the objective row reads **Objective · period**
- **AND** each chain row names its issue type and kind beneath the title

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

With `objective.write`, each portfolio objective SHALL offer **Map an initiative** directly while reading and inside Edit objectives. The picker SHALL select active root initiatives only. Mapping SHALL set objective attribution only; parent relationships are unchanged. Portfolio objective cards and Edit objectives mapped rows SHALL NOT offer controls to unmap an initiative; its objective is changed or cleared from the side drawer's **Parent** selector.

#### Scenario: Mapping from an objective while reading

- **WHEN** a writer with `objective.write` opens a portfolio objective and chooses **Map an initiative**
- **THEN** they can search for and choose an eligible root initiative without entering Edit objectives
- **AND** the objective shows the mapped initiative and its mapped count
- **AND** the mapping survives a reload

#### Scenario: A read-only viewer

- **WHEN** a user without `objective.write` reads a portfolio board
- **THEN** the direct mapping control is not offered

#### Scenario: Removing a mapping

- **WHEN** a person removes an initiative from its objective
- **THEN** the portfolio objective card offers no remove or unmap button
- **AND** the initiative's side drawer Parent selector can choose No parent or another objective
- **AND** its parent relationship is unchanged

### Requirement: Portfolio mapping explains ineligible candidates

The objective mapping picker SHALL explain that nested initiatives inherit their parent’s
objective. A search matching a nested initiative SHALL show it disabled with **Nested under
&lt;root&gt; — map &lt;root&gt; instead**; archived and already-mapped matches SHALL appear
disabled with their reason.

#### Scenario: Explaining a nested match

- **WHEN** the search names a nested initiative
- **THEN** it appears disabled with **Nested under &lt;root&gt; — map &lt;root&gt; instead**
- **AND** it cannot be chosen from the picker
