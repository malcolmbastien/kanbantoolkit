# Board types

Every board has a **type** — **Team**, **Program** or **Portfolio**. Choose it when the board is
made; it is fixed from then on, and the board settings name it without offering to change it.

| | Team | Program | Portfolio |
| --- | --- | --- | --- |
| **What it holds** | Its team's cards, and the initiatives they roll up into | Its own initiatives, plus a band for each linked workflow | Objectives and the initiatives mapped to them, wherever those live |
| **What it shows** | Discovery and Delivery views; cards flows, the initiatives flow, dashboard, timeline, planning, flow metrics, archive | The initiatives flow and bands of linked workflows — a team's initiatives or cards flow, another program's initiatives flow; dashboard, timeline, planning, flow overview | A strategy map: objectives, key results, coverage gaps |
| **Cards** | Yes — a card belongs to a team board | No cards flow of its own; a linked team cards flow is editable there | No cards flow |
| **Flow metrics** | Yes — cards delivery | Yes — linked workflow overview | Not offered |
| **Initiative planning** | Yes | Yes | Not offered |
| **Work map** | Yes — initiatives, people and cross-team blockers | Yes — team-level connections to the program's own initiatives | Not offered |
| **Discovery flow** | One board-owned flow (Ideas / Explore / Ready to commit) | One board-owned flow (Ideas / Explore / Ready to commit) | None |
| **Used for** | Doing the work | Coordinating teams and rolling work up | Deciding and communicating what the work is for |

A program can link a specific workflow: a team board's initiatives flow or any of its cards flows,
or another program's initiatives flow. A portfolio links no workflows and offers none to link: its
surface is based only on the initiatives mapped to its objectives. A board may link several
workflows from the same board, never the same workflow twice. The aggregation graph may be any depth
and mix the levels, so long as it stays **acyclic** — a board cannot end up beneath itself.

## Team boards

The working board. It carries the team's own **cards flows** — one or more sets of the three
delivery columns — the **initiatives flow** the cards roll up into, and one board-owned
**discovery flow** (Ideas, Explore, Ready to commit). The Discovery view works that flow; the
Delivery view shows only delivery. Options reuse the workspace card types and commit from Ready to
commit into one of this board's delivery flows through the card menu's nested **Commit to** menu or
the drawer's **Commit…** action.

An initiative on the same board is the outcome the work belongs to, and its progress is computed from
the cards below it. **Workspace Home** reads every board with a fixed kind badge — Team emerald
Users, Program sky Network, Portfolio violet Layers — and organizes boards with org **Categories**
(General first) and cross-team **Labels**, plus a Templates destination. A selected category shows
the **Archived** button at the right of the board-type filter row, naming that category's
archived-board count, opening those boards read-only until unarchived, and becoming **Back to …**
while they are shown; All boards and labels show no Archived button. The category rows carry no
archived icons and the rail keeps category and label names readable. The **Work map** reads those live initiatives, the people on their cards and the live
cross-team dependency chains their work waits on — showing external dependencies with their team and
assignees, or **Unassigned** — and groups people assigned to live discovery options into one
**Discovery** group whose selected inspector breaks those options down by person. A program board's
Work map reads the same way at team level: its own initiatives, the teams delivering them and
team-to-team dependencies, with no people. A portfolio has no Work map of its own.

## Program boards

A coordination board; the app's label for this level is **Program**. A program board has its own
discovery flow, its own initiatives flow (the only delivery destination for commitment), and a
**band for each linked workflow**:
a linked initiatives flow shows the initiatives from the team or program beneath it, and a linked
cards flow shows that workflow's lanes and cards as an editable cards workflow. It carries no cards
flow of its own: the work belongs to the team that does it.

A program answers what a single team cannot: which initiatives are moving, which are blocked or
waiting, which teams depend on each other, and how another team's chosen cards flow is running.
Its **Connections** lens draws strings between every card the surface renders, including its own
initiatives and the cards in linked workflows, so cross-board dependencies and hierarchy are read
in one place without leaving the program.

**Link a workflow** opens a two-step picker: choose the board whose workflow to read, then choose
one of that board's workflows still available to link. A back control returns to the board list.

On the **Dashboard**, the Initiatives table is the program's own tracked work; **Needs attention**
reads the initiatives from the boards it links, names the board that carries each one, and opens that
board when a row is chosen. In place of a cards-flow reading, **Linked work** summarises each linked
board: its initiatives by derived status and how many are open. Choosing a card opens that board. An
initiative row shows its board's **Category** where one is set; the generic
**Initiative** type is not repeated.

On **Planning**, a program board reads the delivery history and forecasts of its own initiatives,
with the leaves below them followed wherever those leaves live on linked teams.

On **Flow**, a program board compares the delivery workflows it links at a high level. Each linked
cards workflow shows in flight, delivered in the selected window, lead time, cycle time and flow
efficiency. Each linked initiatives workflow shows open committed initiatives, delivered in the
window, delivery time and the oldest open initiative, using the Planning view's clocks; discovery
flows are ignored.
A shared window (4 to 26 weeks, or all history) is in the URL; each workflow is read independently
from its own board's recorded moves and nothing is summed across workflows. The program overview
carries no detailed charts, forecast or CSV export.

On the **Timeline**, a program board groups the board's own top-level initiatives into collapsible
swimlanes. Each lane heads with the top-level initiative's own target window, then every dated
descendant — nested initiatives and the cards that carry them, wherever those live — on an indented
row beneath. Guides in the frozen column tie each row to its parent. A card row names the board that
carries it. An initiative with work below it also shows a dashed child range — its earliest
descendant's start to its latest descendant's end; when the initiative has no dates of its own, that
derived range is its bar. A due date is a rose diamond on the row, separate from the target window.
A heading counts its dated, undated and archived descendants — or hidden dated rows while folded —
and top-level headings align whether or not they have child rows; a card row names its type and an
initiative row names its category; work with no dates stays counted rather than given an invented day.
The **Items with no dates** section lists wholly undated roots and every undated descendant as rows
naming issue type, parent and status with inline date fields; a heading's undated count highlights
that lane's rows there, scrolls the first into view and focuses its first date field, while the
title opens the row's drawer. A single undated item in the lane selects and opens that row from
the count link; a multi-item lane dismisses any drawer showing an unrelated item. There is no hidden-dependency control or notice when endpoints are
collapsed or off-screen. Stage bars and legends use the board columns' own header tints and dark
ink, following the active theme, with frozen-column stage dots matching the legend swatches' fill
and border. A **Marks** legend names target windows, single-day targets, due dates and the dashed
rolled-up mark. The dependency toggle and its legend sit together in the reading toolbar, not with
the date scale, and the toggle stays in place when the legend appears or disappears. The toggle
shows the number of dependency lines currently drawable and is disabled with no legend when that
number is zero. Dates edit inline on every Timeline row through **Target start**, **Target end**
and **Due date** fields; valid changes save at once, invalid windows show a reason, and undated
rows commit together when focus leaves. The side drawer opens deliberately from a label title, a
bar/marker click or an undated row title, never from editing fields or row background; narrow
phone columns keep the compact date sheet opened by tapping a bar. There are no hover
link/calendar icons, drag scheduling, selection, undo/redo or link authoring. Clicking a label
title opens its drawer without the press closing an open drawer first, and a subtle focus control
on every row with a bar scrolls the timeline so that bar is centred in view; no floating
left/right edge indicators are drawn. The timeline can switch
semantic scales (Day/Week/Month/Quarter/Year) or Fit the whole span, use Expand all and Collapse
all to open or fold every group chevron, filters its rows by search, board, owner, stage,
priority, card type, initiative category, tag, warnings and done state with matching counts, groups by
hierarchy, board, owner, stage or priority, sorts within groups including manual row order with
buttons, keyboard and a drag grip, toggles label columns, colours bars by stage, health, owner or
board with a legend, saves view readings in this browser and draws dependency lines between
visible bars — red when target dates overlap, with a conflicts-only filter and no
hidden-dependency control or notice. An optional critical-path lens draws float for non-critical
bars, and an exclude-weekends option counts working days without hiding the calendar. The complete
reading is in the URL, **Copy link** copies it and **Export CSV** downloads the filtered visible
columns. A single-day target reads as its date rather than a jargon label.

An initiatives linked band is **read-only** in place: it is a rollup of that board's initiatives, and
the band says so at its header. To move an initiative or change its details, use **Open board**. The
work stays on the board that owns it.

A cards linked band is **editable** in place for moves, additions and card-menu changes under the
owning board's WIP policy and exit criteria. Opening a card from the band gives a read-only drawer
until **Open on** takes the reader to the owning board, where its tags, type and fields belong. In
**Edit layout** its workflow colour, icon and lanes can also be changed, saving to the workflow
that owns them on the team board.

## Portfolio boards

The strategy board. It reads **objectives** as a master–detail inspector: the left **Objectives**
rail carries each objective's health, segmented progress bar, done count and initiative count, and
the focused detail on the right leads with its key results, then its mapped initiatives.
Key results and the coverage gap — an objective nothing serves — are read there too. Objectives
and key results are authored here; an initiative serves one objective, and mapping it to another
moves it.

A portfolio has no cards flow, no linked workflows and no bands. It reads only the initiatives
mapped to its objectives, so a reader sees whether the strategy is covered rather than which squad
is busiest. Its dashboard does not show a cards-flow reading either; cards live on the team boards
beneath it.

<img src="img/guide/portfolio-overview.webp" alt="The Company Strategy portfolio board: the period summary above the Objectives rail and the focused objective detail for Grow activation" width="1100">

*A portfolio board: the period summary, the Objectives rail and the focused detail for the
selected objective, with the initiatives mapped to it beneath.*

**Its settings.** A portfolio board's settings are its title and description: **General** is its
only tab. It has none of the work-shaped settings a team board has — no card types, no tags, no cell for
new cards to land in, no WIP policy and no template — and no **Boards**
tab, because it holds no cards, arranges no lanes and links no workflows. It also has no
level-of-detail control: its master–detail objective inspector is the one fixed reading, so the
Detail dial and its compact button are absent on every width.

### Using objectives on a portfolio board

Each objective belongs to exactly one period, and each period has its own objective set. The
portfolio board reads one period at a time: the **Objectives** rail and focused objective detail
show only the objectives committed for the period selected in the period picker. Switching the
period picker switches the whole objective set, so next quarter can have a different set of
priorities from this quarter. Choosing **Edit objectives** edits that same selected period's
objectives in place on the board, and a new period starts with no objectives of its own. The
board's **Search** view searches its objectives, key results and periods with Period and Health
filters, rather than cards.

Open the portfolio board and choose **Edit objectives**. Editing stays in the main board UI: the
period summary and its picker remain above, **Save** and **Cancel** replace **Edit objectives** in
the secondary bar, and an **Add objective** field appears for the selected period. The period's
objectives stay in the **Objectives** rail; selecting one turns the focused panel on the right
into plain fields for its **name**, **status**, **description** and **key results**, with compact
reorder/delete actions. An objective's period-options menu can move or copy it to another period.
Reading dashboards, mapped initiatives and initiative flows are not shown here.
Save is disabled until something changes; Save commits the objectives and key results, while
Cancel or Escape discards the draft and returns to the reading board. Nothing is committed until
Save. Objectives and key results are authored here; there is no separate Objectives screen.

**Periods.** A period is a record with a name and the window it covers, not a label typed onto each
objective. A writer manages periods in the separate **Periods** window opened from the secondary
bar beside **Edit objectives** while reading. Press **New period**, name it (for example `FY27 Q1`)
and give it a **Starts** and **Ends** date; its first objective joins it. Each period row shows its
name, phase, window and how many objectives are committed to it, with **Edit period** and
**Delete period** always in the same place. **Edit period** opens its name and dates;
**Save period** writes them, and **Cancel** leaves the record as it was. **Delete period** is
disabled with the reason while any objective is committed for that period. The selected period has
its own header — name, window, phase, time left or countdown, and an elapsed bar. A period is read
against today as **Active**, **Upcoming** or **Past** (or **No window** when it has no dates). The
window belongs to the period, so setting it once is the deadline for every objective committed for
it: an objective has no target date of its own. The period summary keeps a wide **Period** picker
that switches which period is displayed — and with it the objective set in the rail, focused
detail and editing board: each option and the trigger show the period name on its own line above
its dates, so both are read unobstructed. Periods read in calendar order — start date, then name —
and a period with no window yet sorts after the dated ones.

**Add an objective.** With the period chosen in the summary picker, type the outcome beside
**Add objective** and press Enter or **New objective**. The focused objective's title, description
and key results are editable in place, with the fields kept to compact widths rather than
stretching across the workspace. There is no cap on how many objectives a period may hold. An
objective's period-options **Period** picker moves it to another existing period, appending it
there and keeping its identity, key results and mapped initiatives. When a later period exists in
reading order, **Copy to next period** creates a new objective in the next period with copies of
its title, description and key results; mapped initiatives stay with the original because an
initiative serves one objective. The top-right control group on the editing card moves an objective **Move up** or **Move
down** inside its period, in reading order, and that order is what the rail keeps; its rose
**Delete** button removes the objective. An objective has no score or lifecycle status of its
own: its period names when it is committed, and completeness is read from the work below.

**Key results.** Add the statements that say what the objective means. A key result is a line of
text, not a number or a target: it is read as a statement on the focused objective's detail, and
the objective's completeness is computed from the work below the initiatives that serve it, so
there is no hand-entered percentage that can disagree with the work.

**Connect an initiative.** Any initiative that is a **top-level outcome** — one that is not part
of another initiative — can be mapped to an objective, wherever its board sits: a team's own
initiative, a program's, or one placed on the portfolio. Each focused objective offers
**Map an initiative** directly while reading the portfolio — mapping is a read-mode action, and
**Edit objectives** does not offer it. The searchable list narrows by title or board; choose an
eligible root initiative to map it. Its work appears in the objective's mapped-initiative rows
beneath, which is the one place the mapped initiatives are listed; the objective's mapped count
says how many are mapped, and no second list of pills sits beside the picker. The portfolio board
opens no card side drawer; to move or clear that objective, follow the mapped initiative's board
origin to its own board and use the **Parent** selector in its side drawer. The portfolio
objective detail itself offers no unmap button. The picker explains that only
parentless initiatives can serve an objective; searching a nested initiative shows it disabled
with **Nested under &lt;top-level initiative&gt; — map &lt;top-level initiative&gt; instead**, so
it is clear which outcome to map instead. Archived initiatives are disabled as archived. An
initiative serves one objective, so choosing one that already serves another moves it; the row
says “moves from …” before you commit. Mapping is attribution: it never sets or changes a parent,
does not count as WIP, and does not move a card. Only users with `objective.write` see the direct
**Map an initiative** control.

Mapped initiative details and the initiative rows are read in the normal portfolio view; **Edit
objectives** hides them so only objective names, descriptions and key results are being managed.
Clearing or moving an initiative's objective is done from its own board's side drawer **Parent**
selector; the portfolio board itself opens no card drawer.

**Why only a top-level outcome.** An objective's completeness is the work below its mapped
initiatives. A nested initiative inherits its parent's objective through the hierarchy, so mapping it
as well would count the same work twice, or leave the parent's card and the objective reading
different numbers. The rule keeps progress a partition: each piece of work counts toward exactly one
objective, and a mapped initiative's percentage is its own rollup. An initiative that is already
mapped cannot be rolled up under another; clear its objective in the card's **Parent** section first,
if the work belongs elsewhere. Parent relationships remain entirely on the initiative's own board —
the portfolio never sets or clears them.

**See the gaps.** An objective that nothing serves says so on the board and has no percentage at
all, because there is no work to read. An objective's completeness is the union of the work below
its initiatives — each item once.

**Follow the link both ways.** A card or initiative whose chain serves an objective leads its
**Relationships** tab with one rounded **Rolls up to** table: an indigo target row labelled
**Objective** naming the objective, its period and the portfolio board, with its **Rolls up to**
chain rows directly beneath it in the same table before **Parent**, each chain row naming the
initiative's type and category. Choosing the target row opens the portfolio
board at that objective, from a team or program board as well as from another portfolio; on the
portfolio itself it scrolls straight to the objective's card. A root initiative keeps the
editable objective picker there; a nested initiative with no mapped ancestor gets no objective
row, and any parent chain stands alone under the same **Rolls up to** heading.

**Read the objective.** Below the period summary, the board uses a master–detail inspector. The
left **Objectives** rail lists every objective in the selected period at the same compact height:
title and health pill, a full-width segmented progress bar, then `9% · 1/11 done` opposite a
bordered **N Initiatives** count pill; adding objectives lengthens the rail without stretching
neighbours. Choosing a rail item focuses the detail panel on the right. The rail carries the
objective's health and progress reading, so the focused detail does not repeat it as Health and
Progress tiles or a detailed Progress card: it leads with the objective's static information as
**Description** and **Key results** cards — side by side when both exist, full-width when only
one does, and absent when neither does; key results carry a tile per statement with any trailing
target shown as a badge — then the mapped initiatives as one row per
initiative, each with its own stage badge, board origin, progress bar and percentage, derived
status (a warning count matching the own warnings, specific issues and subtree findings shown when
expanded, on schedule, scheduled, unassigned or completed on a day) and assignee faces.
On wide windows each row aligns its stage badge, title, board origin, progress bar, percentage,
status and avatar into columns across initiatives; on narrow windows the facts wrap inside the
row. Stage badges stay on one line, and a quiet on-track initiative reads **On schedule** without a
zero count or an expand control. Only an initiative with warnings draws a chevron and expands:
**Initiative warnings** lists warnings on the initiative itself (its own blocker or dates) as
warning rows; **Work below with warnings** lists the specific connected cards named by health rules
in compact rows at a larger type step, whose warning labels, issue title link and any board-origin
column line up when the panel is wide enough, and wrap whole when it narrows. A shared issue board
is named once in the section heading when it differs from the mapped initiative's board, omitted
when it matches, and shown per row only when issues span several boards; each issue title is the
link to its own board, with no separate **Open in board** button; **General warnings** lists
whole-subtree findings that name no single issue. Each section appears only when it has findings,
and a quiet initiative shows no rollup or filler message. The portfolio board opens no card side
drawer: mapped initiative titles are read in place, right-clicking keeps the card context menu
available, and the board-origin link beside a mapped initiative (or the title link on an issue)
opens that item on its own board, with its drawer already open, if they choose to leave.
On narrow windows the rail sits above the focused panel. The focused detail panel and the period
summary carry no top accent cap, just their tinted header/body inside a uniform 1px border rather
than an older left-edge accent border; rail entries stay quiet compact cards. The editing objective's fields are plain form fields without card chrome. The four health
readings — **No coverage**, **At risk**, **Watch** and **On track** — are derived from the
same rules the cards and the strategy map use, and every reading says its words as well as colour.
The detail and the rail all read the same derived row, so they cannot disagree.

**Read the period.** At the top of the portfolio board, the period summary names the current
period — or the nearest upcoming, most recent past, or an undated one when no period is running —
in a wide period picker that also switches which period the summary displays. The period's name is
shown above its dates, and the focus label sits above the picker on the same left edge — no gap
reserved beside it — while the picker keeps its place when a different period is selected. The
board's type is heavier and sized for hierarchy: bold objective and initiative titles step down
from the focused detail to the rail to the mapped-initiative rows, body prose is medium weight,
and small labels stay bold uppercase. Its identity, phase chip, time left/starts/ended reading and
short elapsed bar sit on the left, and it carries no health dashboard. Objective health sits at the
top of the **Objectives** rail on the left, directly above the objective list: four separate tiles
— **On track**, **Watch**, **At risk** and **No coverage** — each carry their own count and status
colour rather than a bundle of tags in one cell, so they read as the health of every objective in
the rail, not of the selected objective's detail card on the right. The period card does not repeat
objective, key-result or mapped-initiative counts, because those statistics are already read in
the **Objectives** rail, mapped-initiative heading and focused detail below. On narrow windows the
health panel sits above the objectives rail and the detail stacks below. The period picker and
summary carry the **Past**, **Active** or **Upcoming** phase and its time reading, so a finished
or future period is never mistaken for the one in flight.

## Choosing a type

Ask what the board is for, not who opens it:

- **Does work move through columns?** A team board.
- **Do you need to see several teams or a value stream together?** A program board.
- **Are you deciding or communicating what the work is for, with objectives and coverage?** A
  portfolio board.

The type is fixed when the board is created. It decides which surfaces exist and where the
initiatives roll up. A board made as a team board and later changed to a program would not gain the
bands of work that was never linked to it — it would lose the cards flow that holds its work instead.
The application therefore refuses the change in the settings panel, in the store and on the server,
rather than warning and proceeding. To change the level, create a new board of the other type and
move or link the work there.

## A worked example

A company runs one portfolio, **Company Strategy**, with objectives such as “Recurring revenue
engine”. The outcome itself lives on the program board that owns it — **Digital line of business** —
and the portfolio links it to the objective; the portfolio holds no initiatives of its own.
**Product Delivery** links the team boards **Team Atlas** and **Team Nova**. Atlas and Nova each work
their own cards; their initiatives appear as bands on Product Delivery; the initiatives that serve an
objective appear on the portfolio's strategy map, whether they live on a program or a team board.

## Related

- [Using the application](using.md) — the board, a card, an initiative and the views.
- [Reading a board](reading-a-board.md) — the drawer, columns, pips, rollups, multiple flows and external dependencies.
- [Lean metrics](metrics.md) — the Flow view for cards and linked workflows, and the Planning view for initiative delivery.
