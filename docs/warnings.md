# Warnings and signals

The application flags work worth looking at without storing a warning anywhere. Every signal is
derived from state the board already keeps — a card's blocked flag, its placement and arrival stamp,
the dependency links, the people and priorities, the rollup, the target window and the day a piece of
work is due — so a badge cannot disagree with the work it describes.

Two tones:

- **Risk** — red. A hard stop somebody else can see: blocked work, work that waits on something not
  done, a due date that has passed.
- **Watch** — amber. Something to look at: nothing moving, nobody owning it, a due date inside the
  week.

Three thresholds recur: **14 days** for age and staleness (`STALE_AFTER_DAYS`), **7 days** for
"due soon" (`DUE_SOON_DAYS`, the window the filter names), and a lane's own **WIP limit**. An
initiative with nothing below it raises nothing.

A **tag** is the board's vocabulary, not a warning: it wears a soft pill with a small tag mark.
A **warning** is a state the card is in: it wears a rounded amber or rose badge with a small
triangle. The shape and the mark say which is which before the words are read, so `tech-debt` and
**Unowned** cannot be mistaken for the same kind of thing. On a Full team card the badges sit in the
top-right corner, in the slot **Blocked** uses; a blocked card shows **Blocked** alone there, at
every detail level, with the reason still in its title and drawer. At Mini detail the tile carries
one top-right status dot — orange-amber for a warning, rose-red for a blocker — and a blocked card's
red dot supersedes its warning dot. A Full initiative card draws no aggregate warning badges: its
child pips carry each child's blocked or warning marker, and their previews name the reasons.

## On a card

| What you see | What it means | What clears it |
| --- | --- | --- |
| **Blocked**, a full-width red band with the reason | Someone marked the card stopped for something that is not another card. | **Unblock** in the card's panel, which records the change in its history. |
| **N blocked**, a red pill on an initiative card | N cards below are explicitly blocked and still open. On a program or portfolio board the count is amber and reads **N blocked below**. | Those cards are unblocked or finished. |
| **2**, in a chain-link badge | The card waits on two items that are not done — on this board or beyond its edge. The count is the summary; the card's **Dependencies** section names each one. Selecting it opens that section and draws this item's connections. An initiative shows the link door when it has child work or a dependency, even at zero; an empty initiative stays quiet. | Every dependency reaches Done, or the links are removed. |
| **Due 12 Mar**, a slate chip | The day the card is promised for. A date, not a state: the target start/end pair in the drawer is the plan a management surface reads, this is the promise a reader is held to. | The due date is moved in the drawer, or cleared. |
| **Due in 2d**, an amber chip | The due date is inside the week the board's **Due soon** filter names. A chip, never a block: the card can still move, and it clears when the work is done or the day moves. | The card is finished, or the date moves out. |
| **3d overdue**, a rose chip | The due date has passed and the card is not done — the same reading as the **Overdue** filter and the dashboard's Overdue count. | The card reaches Done, or the date moves. |
| **Late start**, an amber chip | The planned target start has passed while the card has not begun: a delivery card in Committed, or a discovery option in any discovery stage. A card in In Progress is not late — the stage says the work has begun. | The work starts, or the target start moves. |
| **Unowned**, an amber chip | The card is **In Progress** and nobody is assigned. Work not started still has time to find an owner; work under way needs one now. | Somebody is assigned, or the work leaves In Progress. |
| **Nd in lane**, a grey clock | In its current committed lane (Committed or In Progress) for at least 14 days. Discovery and Done are not aged. Not **Stale**, below. | The card moves to another lane. |

A Done card keeps its history but not its warnings: the age cue, a blocked band and the dependency
count are not drawn on its face. The same applies to a completed initiative's health flags.

A card's own dependency on another card is counted on its face and named in the card's
**Dependencies** section; it clears when the card it waits on reaches Done. A warning that points
at one item says which item: a card waiting on one open dependency reads `Waits on “Lakehouse
ingest pipeline” — not done yet`, and a single late sub-task names that sub-task's text. With
several dependencies the reason keeps the count and names them
(`Waits on 2 items that are not done: “A”, “B”`). When a warning reason names an item in
quotation marks, that title is a link that opens the item in the drawer — the card that waits,
the parent initiative beside a parent warning, and an initiative warning's named card or blocker
alike. An
initiative above it reports that wait as **N waiting**, and when one card below waits, the reason
names that card and the item(s) it waits on.

The Assignee filter's **Unassigned** is the wider reading — any card with no owner at all. **Unowned** is the narrower warning: in progress, and therefore needing somebody now.

## On a discovery option

Discovery options are pre-commitment, so their cards and warnings carry only explicit, relational
and user-entered-date signals: **Blocked**, **Waiting on**, overdue and due-soon due dates,
**Due before target**, late sub-tasks and **Late start** from a passed target start. Delivery-only
**Nd in lane** / **Stale** and **Unowned** badges do not appear there: an idea may rest without
being called stale. The dashboard and delivery health ignore discovery options entirely.

## On an initiative

Health is shown in the initiative's panel and in the dashboard's **Health** column. On the
initiative card itself the aggregate flags are not badges — with many children they would crowd the
title — so the child pips carry the per-child markers instead:

| Level | Meaning |
| --- | --- |
| **At risk** | At least one **risk** flag is raised. |
| **Watch** | Only watch flags are raised. |
| **On track** | No rule found anything to say. |

The flags themselves:

| Flag | Tone | What it means | What clears it |
| --- | --- | --- | --- |
| **N blocked** | risk | N cards below are explicitly blocked and still open. When one is blocked, the reason names it and its blocker reason. | They are unblocked or finished. |
| **N waiting** | risk | N cards below wait on work that is not done. When one card waits, the reason names that card and the blocker(s) it waits on. | That work is done, or the links are removed. |
| **Blocked** | risk | The initiative itself is explicitly blocked; its reason rides on the flag and in the drawer's blocked callout. | It is unblocked. |
| **Overdue** | risk | The initiative's own due date has passed and it is not done. | It is done, or the due date moves. |
| **N overdue** | risk | N items below have a due date that has passed and are not done. A single overdue item is named with its due date; the count drops as items finish or move their due date. | The items finish, or their due dates move. |
| **Due soon** | watch | The initiative's own due date falls inside the next seven days. | It is done, or the due date moves out of the window. |
| **N cancelled** | watch | N delivery items below were cancelled. They remain in the hierarchy as history but no longer count toward progress. Reported in the drawer and the dashboard's health reading, not as a badge on the card face. | The items are restored, or the initiative is cancelled or re-planned. |
| **Stale Nd** | watch | The initiative is committed (Committed or In Progress) and nothing below it has moved for at least 14 days. Where the last movement is unknown, the flag is not raised. | Something below moves. |
| **N unowned** | watch | N cards in progress below have no assignee. A single unowned card is named in the reason. | Each gets an owner, or leaves In Progress. |
| **Late start** | watch | The initiative's own planned target start has passed while its derived section is Committed. Distinct from **N late start**, which counts cards below. | The initiative begins, or its target start moves. |
| **Due before target** | watch | The item's own due date falls before its plan — before its planned start when it precedes both target dates, otherwise before its planned finish, or its only target date when there is no end. | The due date or the target dates are brought into line. |
| **N due before target** | watch | N items below have a due date before their own target plan — the same promise-ahead-of-plan rule as a card's **Due before target** warning. A single item is named with its dates. | Their due dates or target dates are brought into line. |
| **N late start** | watch | N cards below are past their planned target start and have not begun. The rule is the same one a card's own **Late start** badge and the dashboard's attention list read, so a child cannot be late in one place and not another; a single late card is named with its planned start. | The work starts, or each target start moves. |
| **N backlog** (legacy) | watch | Only old four-stage workspaces can carry this finding; discovery options are ignored by delivery health. | Migrate the workspace or commit the work. |
| **N ending later** | watch | N cards below are planned to end after the initiative's target end date. About the plan's window, not the due date: two promises on different days is not an inconsistency. A single card ending later is named in the reason. | The target dates are brought into line, or the cards finish. |

The initiative's own flags and the findings about the work below it are **one list**, shared by
the drawer's warning section and the dashboard's **Health** column: every warning the drawer shows
also appears under Health with the same label, reason and tone, and its own warnings count toward
the level. Items that depend on an initiative are not one of its warnings: the dependency is read
from the items that wait on it and in the initiative's Connections. A no-work initiative therefore still says **Late start** if its own planned start has
passed, while raising no rollup finding. A completed or archived initiative keeps no warnings.

In the item panel a blocked item says so once: a rose **Blocked** callout under the title carries
the blocker reason (when one was recorded) and **Unblock** while the panel is editable, staying in
the header on every tab. The health column names **Blocked** for that state, while the drawer does
not repeat the blocker as a warning row; the remaining findings are gathered under one **N
warnings** heading. Every warning box — a card's, its parent initiative's and an initiative's —
stacks each warning's pill above its explanation, with a subtle divider between rows: every pill
and reason shares one left edge, so long labels never crowd the copy and reasons or named
references wrap within the box however long they are. A card's **Waiting on** warning lists each
open dependency as its own selectable row with its stage and a rose **Blocked** badge when the
linked item is blocked, rather than inlining quoted titles in the sentence; the Relationships
**Depends on** section marks a blocked linked item in place on its one row. An initiative's warning lists any affected
cards directly beneath its reason without a chip strip or expand control, so its reasons stay
readable in a read-only drawer; the warning box never repeats the board link, which belongs to the
off-board notice. The flags also live on the dashboard, while the initiative face relies on the
child pips. **Due before target** is shown for a card and an
initiative alike when its due date falls before its plan — naming the planned start when it
precedes both target dates, otherwise the planned finish or its only target date. The timeline
rings the same reading; in the panel and the dashboard's Health column it is a watch beside Overdue
and Late start, and it clears when the due date or the target dates are brought into line. It is
shown, never enforced.

## On the dashboard

The **Needs attention** band reads the population the board renders: cards on a team board,
initiatives on a program or a portfolio. Its tiles are counts, and its table lists the items behind
them:

| Signal | Tone | What it means | What clears it |
| --- | --- | --- | --- |
| **Blocked** | risk | On a card: explicitly blocked, with the reason it carries. On an initiative: the health rule **N blocked**, or its own blocked flag. | It is unblocked, or the cards below are. |
| **Waiting on** | risk | On a card: it waits on another item that is not done, read from the dependency links and named in the reason when there is one. On an initiative: its own open dependency, or the health rule **N waiting**. | The item waited on is done, or the link is removed. |
| **Overdue** | risk | This card's or initiative's own due date has passed and it is not done. | It is done, or the date is moved. |
| **Due soon** | watch | Its due date falls inside the next seven days — the window the board's **Due soon** filter names — and it is not done. A row never carries both **Overdue** and **Due soon**: a passed day is late, not soon. | It is done, or the date moves out of the window. |
| **Late start** | watch | Its planned target start has passed and it has **not started**: a card in Committed, an initiative whose derived section is Committed. The date is the plan; the board's stage records whether work began, so an item under way is not late. An item with no planned start says nothing. | The work starts, or the target start is moved. |
| **Stale** | watch | On a card: it has sat in Committed or In Progress for at least 14 days. On an initiative: the health rule **Stale Nd**. Discovery options are outside delivery health. | It moves. |
| **Unowned** | watch | On a card: it is **In Progress** and nobody is assigned. On an initiative: the health rule **N unowned**, counting In Progress cards below with no owner. Work that has not started does not need an owner yet. | Assign somebody, or the work leaves In Progress. |

The table also names each item's **Priority** — Urgent, High, Medium or Low; an unprioritised item
shows a dash. The list leads with the highest priority, so an urgent card with one signal is read
before a low card with several. Within a priority the order is unchanged: more signals first, then
the longest-known age, then the title. Work nobody has prioritised comes after the judged rows.

On a team board the band opens with **All issues** — every card carrying a signal. On a program
board it opens with **All linked** — every linked initiative carrying a signal. On a portfolio board
no tile is selected until you choose one; the table below starts with every initiative. The all tile
is a way back from a filter rather than a signal of its own, the one tile with no tone.

The dashboard's initiatives table also shows the **Health** column with each flag from that same
list — the initiative's own blocker, overdue, due-soon, late-start, due-before-target and
dependency warnings as well as the rules about the work below it. Its **Dates** column reads the
target window, with the initiative's due date — and its own overdue chip — under it.
The initiative cell names the initiative, its board's **Category** where one is set, and when it has child
initiatives, how many; the child card pips are not repeated there, because **Work progress** and
**Health** already carry those readings.
A health reason that names particular cards names them in its explanation, and opening one of those
cards shows the same reason under **From the parent initiative**, with a link back to the initiative.
A rule the card already shows as its own warning is not repeated in the parent section.
On a **program** board the Initiatives table is the work the board tracks; **Needs attention** is its
own list of initiatives from the boards it links. Each linked row names the board that carries it,
and opening a row takes you to that board. A program's own initiatives are not repeated in the linked
list. **Linked work** summarises each linked board's initiatives by derived status and open count;
choosing a card opens that board. On a **portfolio** board the band is a filter for the Initiatives table: no tile is selected
until you choose one, **All warnings** narrows to the initiatives carrying any signal, and clearing
the filter returns to every initiative. On a **team** board the band is its own review list of cards,
which is a different population from the initiative table.

## On a portfolio board

The portfolio board and its **Edit objectives** mode add warnings about coverage, not flow:

| What you see | What it means | What clears it |
| --- | --- | --- |
| **No initiative is mapped to this objective**, an amber line on an objective | The objective has no work mapped to it, and no completeness figure. | Map a top-level initiative to the objective. |

Mapping is attribution, never WIP: moving an initiative between objectives does not move a card or
raise a limit.

## On a lane

| What you see | What it means | What clears it |
| --- | --- | --- |
| **N/limit** in a soft amber pill, with **At limit** | The lane is **at** its WIP limit. That is a normal, expected state: the column keeps its stage colours, and a warm amber count and line say only that the next card would exceed the limit. No tape and no alert icon — that language belongs to a breach. | Cards leave the lane. |
| **N/limit** in red, an alert icon, rose hazard tape, a solid rose header and **Over WIP limit** | A **Discovery** or **Delivery** lane is **over** its WIP limit. The breach is on the column, in a pattern the board uses nowhere else. | Cards leave the lane. |
| A move that does not happen, or asks for a reason | The board's **WIP enforcement**: **justify** holds the move until a reason is given, recorded on the card; **block** refuses it; **visualize** only marks the lane and lets the move through. A cell that lists **exit criteria** — or inherits them from a parent lane — also refuses a card moving forward out of it while any criterion is unticked — the refusal names the cell and how many are open, and a WIP reason does not waive it; moving backwards to an earlier stage is allowed. Dragging forward over a later cell previews the refusal with a rose gap, a no-drop cursor and an **Exit criteria open** hint in front of the dragged card before the drop raises the notice. | The move is completed with a reason, the card's exit criteria are ticked, or the card is placed elsewhere. |
| **N/limit** on an initiatives section, with the same amber line or rose tape | The initiatives whose rollup put them in that section have reached its WIP limit. This is a **warning only**: moving a card that changes a rollup is never held or refused by it. | The work below rolls an initiative into another section, or the limit changes. |

The count is the column's own, not the filtered view's: narrowing what you see never changes the load
a column carries. An initiatives section counts **initiatives**, not the cards below them — its
count comes from their rollup, so the number moves when work beneath them moves.

## What is not a warning

- The **Blocked** and **Due soon** options in the filter panel narrow the board; they are not badges,
  though **Due soon** and **Overdue** read the same due date the chips do.
- A finished item's **archived**, **cancelled** or **discarded** outcome is a fact about where it went, not a
  warning.

## Related

- [Reading a board](reading-a-board.md) — the columns, pips, rollups, multiple flows and external dependencies.
- [Board types](board-types.md) — team, program and portfolio boards.
