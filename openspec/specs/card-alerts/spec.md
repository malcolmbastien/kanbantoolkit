# card-alerts Specification

## Purpose

Defines where a card shows that it is blocked or carries a warning, at every level of detail.

## Requirements

### Requirement: A Full card carries one status pill in its header strip

On **Full** a team card SHALL show at most one status pill in the header strip's right slot —
**Blocked**, **Unowned**, or the first warning — beside its priority square. **Blocked** is solid
rose-600 with white bold uppercase text; **Unowned** is amber-100 with amber-300 border and
amber-900 ink. Further warnings SHALL sit in a secondary body row, keeping their titles and
reasons. Initiative cards draw no aggregate flags.

#### Scenario: A late-start card

- **WHEN** a card's planned start has passed and it has not started
- **THEN** its **Late start** warning is visible with its reason title
- **AND** it is either the single status pill in the header strip or in the secondary body row

#### Scenario: More than one warning

- **WHEN** a non-blocked card has both an Unowned state and late sub-tasks
- **THEN** the Unowned pill is the header's status pill
- **AND** the late sub-task warning sits in the secondary row in the body
- **AND** the priority square follows the status pill in the strip

#### Scenario: Header strip limit

- **WHEN** a card waits on open work and is blocked
- **THEN** the strip's right holds the Blocked pill and its priority square only
- **AND** `Waiting on N` sits on the parent row in the body

### Requirement: An initiative card relies on its child pips for warnings

A Full initiative card SHALL NOT draw aggregate health-flag badges in its header or body. Its child pips SHALL retain their blocked and warning markers, and a pip preview SHALL name that child's warnings. The initiative's own late start, when it has one, MAY be shown as its single top-right warning badge unless the initiative is blocked. Aggregate flags remain in the drawer and the dashboard.

#### Scenario: An initiative with warned and blocked children

- **WHEN** an initiative's health rules raise flags for work below it
- **THEN** no aggregate warning badges are drawn on the initiative card
- **AND** the flagged child's pip wears the warning marker
- **AND** the blocked child's pip wears the blocked marker

### Requirement: Blocked supersedes warning markers

When a card itself is blocked, it SHALL show the **Blocked** badge or marker alone: no warning
badge or secondary warning row at Full, no warning triangle at Summary or Compact detail, and no
warning marker at Mini detail. The blocker-reason box, warning reasons in titles and hover readings,
and the drawer's warnings remain available.

#### Scenario: A blocked card with a warning

- **WHEN** a card is blocked and also carries a warning
- **THEN** the top-right status slot shows **Blocked** only
- **AND** no warning badge or secondary warning row is drawn beside it

#### Scenario: A blocked card at Summary or Mini

- **WHEN** a blocked card is drawn at Compact, Summary or Mini detail
- **THEN** it shows the blocked badge or marker
- **AND** it shows no warning triangle or warning marker

### Requirement: Mini carries one status dot

A Mini tile SHALL draw at most one status dot, in the tile's top-right corner: orange-amber for a warning and rose-red when the card itself is blocked. When both are true, the blocked dot SHALL be the only one drawn; no warning marker SHALL appear beside it or in another corner. Hover, focus and accessible readings SHALL keep the reasons for either tone. The dot SHALL NOT change which facts warn.

#### Scenario: A Mini tile with a warning only

- **WHEN** a card that is not blocked carries one or more warnings at Mini detail
- **THEN** its tile shows one orange-amber status dot in the top-right corner
- **AND** its hover and accessible readings give the reasons

#### Scenario: A blocked Mini tile with warnings

- **WHEN** a card is blocked and also carries a warning at Mini detail
- **THEN** its tile shows one rose-red blocker dot in the top-right corner
- **AND** no warning marker is drawn beside it or in another corner
- **AND** its hover and accessible readings still give the blocked and warning reasons

### Requirement: A warning's reasons stay reachable

Moving or removing a warning badge SHALL NOT remove its reason. Each badge keeps its title, child
pip previews name their warnings, Mini, Compact and Summary readings keep their reasons in hover
and accessible names, and the drawer keeps every reason. A blocked card's hover reading SHALL frame
the popup in rose-300 and show one rose-100 **Blocked** callout with a rose-200 border under the
title, with the recorded reason when present; remaining findings stay in the warning list.

#### Scenario: Reading the reason

- **WHEN** a reader hovers or focuses a moved warning badge
- **THEN** its reason is given in the same words as before

#### Scenario: Reading a blocked card's hover reading

- **WHEN** a reader hovers or focuses a blocked card at Compact or Mini
- **THEN** the popup has a rose-300 border and a dedicated rose-100 Blocked callout under the title
- **AND** the recorded blocker reason appears in that callout when present, with no empty reason line when absent
- **AND** remaining warnings stay under Why it is marked without repeating Blocked

### Requirement: A blocked item states itself once in the item panel

An active blocked card or initiative SHALL show its state once, in a **Blocked** callout under the
title: ban mark, **Blocked**, the recorded reason when present, and **Unblock** when editable.
With no reason, the mark, label and **Unblock** SHALL be vertically centered on one line with no
empty line. The callout SHALL stay in the header on every tab. The warning summary counts and
lists only remaining findings, never a duplicate **Blocked** row; archived items show neither
callout nor warnings.

#### Scenario: A blocked card with a reason and another warning

- **WHEN** a blocked card has a blocker reason and one other warning
- **THEN** the drawer shows one **Blocked** callout under the title with the reason and **Unblock**
- **AND** the warning summary reads **1 warning** and lists the other finding alone

#### Scenario: A block with no reason

- **WHEN** a card is marked blocked without a reason
- **THEN** the callout shows **Blocked** and **Unblock**
- **AND** the mark, label and button share one vertical center line
- **AND** no empty reason line is drawn

#### Scenario: Unblocking from the callout

- **WHEN** a person presses **Unblock** in the callout
- **THEN** the callout disappears and **Mark blocked** is offered again
- **AND** the remaining warnings keep their count and rows

#### Scenario: Blocking from the header

- **WHEN** a person marks an unblocked item blocked with a reason
- **THEN** one callout appears under the title with that reason
- **AND** the blocker is not added to the warning summary

### Requirement: The drawer warns when a promise undercuts its plan

When an item's due date falls before its plan — its planned finish, or its only target date if
there is no end — its drawer SHALL list **Due before target** naming both dates; an initiative's
Health column SHALL carry it. Its reason SHALL name the planned start when the promise precedes
both dates, otherwise the date it precedes. A due date on or after the target, no target date, and
finished or archived work carry no warning. It changes no date, status, rollup or section and
blocks no move.

#### Scenario: A card promised before its planned start

- **WHEN** a card is due on 1 November and its target window runs from 5 November to 10 November
- **THEN** its drawer lists **Due before target** among its warnings
- **AND** the warning names its due date and planned start

#### Scenario: A card promised before its planned finish

- **WHEN** a card is due on 5 November and its target window ends on 10 November
- **THEN** its drawer lists **Due before target** among its warnings
- **AND** the warning names its due date and planned finish

#### Scenario: An initiative promised before its planned start

- **WHEN** an initiative is due on 1 November and its target window runs from 5 November to 10 November
- **THEN** its drawer lists **Due before target** among its own warnings
- **AND** the warning names its due date and planned start

#### Scenario: An initiative promised before its planned finish

- **WHEN** an initiative is due on 5 November and its target window ends on 10 November
- **THEN** its drawer lists **Due before target** among its own warnings, beside any health findings about the work below
- **AND** the dashboard's Health column lists **Due before target**

#### Scenario: The promise is on or after the planned finish

- **WHEN** a card is due on 10 November and its target window ends on 10 November
- **THEN** its drawer does not list **Due before target**

#### Scenario: There is no target date

- **WHEN** an item has a due date and no target date
- **THEN** its drawer does not list **Due before target**, and no reading is invented

### Requirement: Compact detail draws one line per card

The Detail dial SHALL offer **Compact** between Mini and Summary. A Compact card SHALL be one line:
colour edge, truncated title, blocked mark in the left accent or warning mark, initiative
percentage, due chip and first person. It SHALL draw no exit-criteria chip. Its accessible name and
hover/focus layer SHALL carry type, parent, people, dependencies, exit-criteria counts and warning
reasons. It SHALL still open, drag, take its menu and show selection; the choice is remembered per
board.

#### Scenario: A row reads at a glance

- **WHEN** a board is drawn at Compact detail
- **THEN** each card is one line under 36px tall
- **AND** its title, colour edge, due day and first person are on that line

#### Scenario: A cell with exit criteria

- **WHEN** a Compact card's cell lists exit criteria
- **THEN** its row draws no exit-criteria chip and keeps the `data-card-exit-criteria` state
- **AND** the accessible name and reading layer carry the ticked and total counts

#### Scenario: The row keeps the whole reading

- **WHEN** a Compact card is blocked
- **THEN** its rose left accent carries the blocked mark and no separate Blocked pill takes width from the title
- **WHEN** a Compact card carries a warning
- **THEN** the row shows the warning triangle alone
- **AND** the accessible name and reading layer carry the reason

#### Scenario: Hovering or focusing a Compact row

- **WHEN** a reader hovers or focuses a Compact card
- **THEN** the same reading layer a Mini tile opens is shown beside it
- **AND** the layer takes no pointer events and the row does not change height
- **AND** the row has no native title tooltip to overlap it

#### Scenario: Compact behaves like any card

- **WHEN** a person clicks or drags a Compact card
- **THEN** the drawer opens or the card moves as at any detail
- **AND** the choice survives a reload

### Requirement: Warning chips stay on one row without layout shift

In the item drawer's warning section, warning chips SHALL sit on one non-wrapping row that
scrolls sideways when their labels exceed the available width. The drawer's scrolling region
SHALL reserve its scrollbar gutter so an expansion that brings up a scrollbar SHALL NOT change the
content width, rewrap the chips or move them.

#### Scenario: Expanding a warning causes overflow

- **WHEN** a person opens an initiative warning and the expanded details make the drawer scroll
- **THEN** the warning chips keep their positions on one row
- **AND** the warning section keeps its width and the chips do not wrap

#### Scenario: More warnings than fit

- **WHEN** an initiative carries more warning chips than fit on one line
- **THEN** the chips stay on one row and the strip scrolls sideways rather than wrapping

### Requirement: Warning chips are not clipped by their scrolling strip

The drawer's warning chip strip SHALL keep padding around its chips so each chip's ring, rounded
corners and full label height SHALL fit inside the scrollport. The padding SHALL NOT move the
chips out of line with the drawer fields or rewrap them.

#### Scenario: Reading the warning chips

- **WHEN** a person opens an initiative's Overview with warnings
- **THEN** every warning chip shows its complete ring and rounded ends
- **AND** the chips stay on one row inside the scrolling strip

### Requirement: Every initiative warning chip carries its expand chevron

Every warning chip in an initiative's drawer warning section SHALL show the expand chevron and
report its expanded state, because every chip opens its reason. A rule that names cards SHALL list
them beneath the reason; a warning with no cards, such as the initiative's own overdue date, SHALL
still open and show its reason.

#### Scenario: Opening a warning with no cards

- **WHEN** a person presses the initiative's own Overdue warning chip
- **THEN** the chip rotates its chevron and reports itself expanded
- **AND** the panel shows its reason with no empty card list

#### Scenario: A warning with cards

- **WHEN** an initiative warning rule names cards to act on
- **THEN** its chip carries the same chevron
- **AND** opening it shows its reason followed by its cards

### Requirement: An Overdue warning names the item it is about

An Overdue warning's reason SHALL name the current item: **This initiative's due date (date) has
passed** on an initiative and **This card's due date (date) has passed** on a card. The same
wording SHALL be used in the drawer, dashboard health and attention readings and My work signals;
it SHALL NOT say "Its due date".

#### Scenario: An overdue initiative

- **WHEN** a person opens the warnings of an overdue initiative or reads its dashboard Health
- **THEN** the Overdue reason reads `This initiative's due date (date) has passed`

#### Scenario: An overdue card

- **WHEN** an overdue card's warning or My work signal explains itself
- **THEN** the reason reads `This card's due date (date) has passed`

### Requirement: A warning that points at one item names it

A card warning that points at one item SHALL name that item in its reason instead of giving only
a count. A card waiting on one open dependency SHALL say `Waits on “<title>” — not done yet`; a
single late sub-task SHALL name that sub-task's text. Several items SHALL keep count wording and
name the items where the reason lists them.

#### Scenario: A card waits on one dependency

- **WHEN** a card waits on one open card called Lakehouse ingest pipeline
- **THEN** its waiting warning reason reads `Waits on “Lakehouse ingest pipeline” — not done yet`
- **AND** its warning label still reads **Waiting on**

#### Scenario: A single late sub-task

- **WHEN** one open sub-task on a card is past its due date
- **THEN** the late sub-task warning reason names that sub-task's text

#### Scenario: Several dependencies

- **WHEN** a card waits on two open items
- **THEN** the warning reason keeps the count and lists the two titles

### Requirement: Named warning items are links

A quoted item title in a warning's reason SHALL be an inline control that opens that item, in the
item drawer's card warnings, expanded initiative warnings and parent warnings. Named card and
initiative titles SHALL use curly quotation marks wherever they are linked in a warning, including
a parent warning's named initiative. Unnamed reasons SHALL remain plain text.

#### Scenario: Opening a named blocker

- **WHEN** a card's waiting warning reads `Waits on “Lakehouse ingest pipeline” — not done yet`
- **THEN** the quoted title is a control
- **AND** activating it opens Lakehouse ingest pipeline in the item panel

#### Scenario: A named item in an initiative warning

- **WHEN** an initiative warning reason names one card below and its blocker
- **THEN** both quoted titles open their items

#### Scenario: A parent warning names its initiative

- **WHEN** a card shows a finding from its parent initiative
- **THEN** the parent title is quoted and opens that initiative

### Requirement: Card warnings stack each pill above its reason with dividers

A card's drawer warning box and its parent-initiative warning box SHALL stack each warning as a
pill above its explanation, all sharing one left edge. Rows after the first SHALL carry a subtle
divider with padding above the next pill, and long reasons or named warning references SHALL wrap
inside the box without widening it.

#### Scenario: Reading several card warnings

- **WHEN** a person opens a card carrying several warnings with different labels and reason lengths
- **THEN** each warning pill sits above its explanation at the same left edge as the reasons
- **AND** a subtle divider with padding separates each later warning

#### Scenario: A warning of any length

- **WHEN** a card warning has a long reason naming a long dependency or blocker
- **THEN** the explanation and the named reference wrap inside the warning box
- **AND** the warning row and warning box do not overflow or widen

#### Scenario: A parent warning

- **WHEN** a card shows findings under From the parent initiative
- **THEN** those warnings use the same stacked pill-above-reason rows with dividers
