# Board types

Every board has a **type** — **Team**, **Program** or **Portfolio**. Choose it when the board is
made; it is fixed from then on, and the board settings name it without offering to change it.

| | Team | Program | Portfolio |
| --- | --- | --- | --- |
| **What it holds** | Its team's cards, and the initiatives they roll up into | Its own initiatives, plus a band for each linked workflow | Objectives and the initiatives mapped to them, wherever those live |
| **What it shows** | Cards flows, the initiatives flow, dashboard, timeline, planning, flow metrics, archive | The initiatives flow and bands of linked workflows — a team's initiatives or cards flow, another program's initiatives flow; dashboard, timeline, planning, flow overview | A strategy map: objectives, key results, coverage gaps |
| **Cards** | Yes — a card belongs to a team board | No cards flow of its own; a linked team cards flow is editable there | No cards flow |
| **Flow metrics** | Yes — cards delivery | Yes — linked workflow overview | Not offered |
| **Initiative planning** | Yes | Yes | Not offered |
| **Work map** | Yes | Not offered | Not offered |
| **Used for** | Doing the work | Coordinating teams and rolling work up | Deciding and communicating what the work is for |

A program can link a specific workflow: a team board's initiatives flow or any of its cards flows,
or another program's initiatives flow. A portfolio links no workflows and offers none to link: its
surface is based only on the initiatives mapped to its objectives. A board may link several
workflows from the same board, never the same workflow twice. The aggregation graph may be any depth
and mix the levels, so long as it stays **acyclic** — a board cannot end up beneath itself.

## Team boards

The working board. It carries the team's own **cards flows** — one or more sets of the four typed
columns — and the **initiatives flow** the cards roll up into.

An initiative on the same board is the outcome the work belongs to, and its progress is computed from
the cards below it. The **Work map** reads those live initiatives and the people on their cards,
abstracting cards into the initiative–person connections; a programme or portfolio coordinates the
work instead and has no Work map of its own.

## Program boards

A coordination board; the app's label for this level is **Program**. A program board has its own
initiatives flow, which holds the outcomes the program owns, and a **band for each linked workflow**:
a linked initiatives flow shows the initiatives from the team or program beneath it, and a linked
cards flow shows that workflow's lanes and cards as an editable cards workflow. It carries no cards
flow of its own: the work belongs to the team that does it.

A program answers what a single team cannot: which initiatives are moving, which are blocked or
waiting, which teams depend on each other, and how another team's chosen cards flow is running.

**Link a workflow** opens a two-step picker: choose the board whose workflow to read, then choose
one of that board's workflows still available to link. A back control returns to the board list.

On the **Dashboard**, the Initiatives table is the program's own tracked work; **Needs attention**
reads the initiatives from the boards it links, names the board that carries each one, and opens that
board when a row is chosen. In place of a cards-flow reading, **Linked work** summarises each linked
board: its initiatives by derived status, how many are open, and how many need attention. Choosing a
card opens that board. An initiative row shows its board's **Kind** where one is set; the generic
**Initiative** type is not repeated.

On **Planning**, a program board reads the delivery history and forecasts of its own initiatives,
with the leaves below them followed wherever those leaves live on linked teams.

On **Flow**, a program board compares the workflows it links at a high level. Each linked cards
workflow shows in flight, delivered in the selected window, lead time, cycle time and flow
efficiency. Each linked initiatives workflow shows open committed initiatives, Backlog, delivered
in the window, delivery time and the oldest open initiative, using the Planning view's clocks.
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
Work with neither a target date nor a due date is counted on the lane rather than given an invented
day, and a top-level initiative with no dated work at all stays in the unscheduled tray.

An initiatives linked band is **read-only** in place: it is a rollup of that board's initiatives, and
the band says so at its header. To move an initiative or change its details, use **Open board**. The
work stays on the board that owns it.

A cards linked band is **editable** in place: its cards can be opened, edited, added and moved between
lanes under the owning board's WIP policy and exit criteria. In **Edit layout** its workflow colour,
icon and lanes can also be changed, saving to the workflow that owns them on the team board.

## Portfolio boards

The strategy board. It leads with the **strategy map**: the initiatives grouped by the
**objectives** they serve, with key results and the coverage gap — an objective nothing serves.
Objectives and key results are authored here; an initiative serves one objective, and mapping it to
another moves it.

A portfolio has no cards flow, no linked workflows and no bands. It reads only the initiatives
mapped to its objectives, so a reader sees whether the strategy is covered rather than which squad
is busiest. Its dashboard does not show a cards-flow reading either; cards live on the team boards
beneath it.

<img src="img/guide/portfolio-overview.webp" alt="The Company Strategy portfolio board: Portfolio at a glance above objective flows for Grow activation, Improve reliability and Reduce cost to serve" width="1100">

*A portfolio board: the risk reading at the top, then each objective with the initiatives mapped to
it in the board's own four-stage flow.*

**Its settings.** A portfolio board's settings are its title and description: **General** is its
only tab. It has none of the work-shaped settings a team board has — no card types, no initiative
kinds, no tags, no cell for new cards to land in, no WIP policy and no template — and no **Boards**
tab, because it holds no cards, arranges no lanes and links no workflows.

### Using objectives on a portfolio board

Open the portfolio board and choose **Edit objectives**. The board stays in place: the objectives you
are already reading become editable, and the period controls appear above them. Objectives and key
results are authored here; there is no separate Objectives screen.

**Periods.** A period is a record with a name and the window it covers, not a label typed onto each
objective. Choose one in **Period**, or press **New period**, name it (for example `FY27 Q1`) and give
it a **Starts** and **Ends** date; its first objective joins it. The selected period has its own
header — name, window, and how many days into the window today sits, with a progress bar. The window
belongs to the period, so setting it once is the deadline for every objective committed for it: an
objective has no target date of its own. The name and dates are read-only until **Edit period** is
pressed; **Save period** writes them, and **Cancel** leaves the record as it was. A period can be
deleted only while no objective is committed for it. Periods read in calendar order — start date,
then name — and a period with no window yet sorts after the dated ones.

**Add an objective.** With the period chosen, type the outcome beside **New objective** and press
Enter or the button. The card's title and description are editable in place. Aim for three to five
objectives in a period; the view warns above five, because the limit is a commitment rather than a
capacity. The arrow buttons on an objective move it up or down inside its period, in the map's reading
order, and that order is what the map keeps. An objective is **Draft** while it is being written,
**Active** while its period is running, **Archived** once that period is done, or **Cancelled** if it
was dropped. There is no score: the completeness read from the work below is the measure.

**Key results.** Add the statements that say what the objective means. A key result is a line of
text, not a number or a target: the objective's completeness is computed from the work below the
initiatives that serve it, so there is no hand-entered percentage that can disagree with the work.

**Connect an initiative.** Any initiative that is a **top-level outcome** — one that is not part
of another initiative — can be mapped to an objective, wherever its board sits: a team's own
initiative, a program's, or one placed on the portfolio. Each objective card offers **Map an
initiative** directly while reading the portfolio (no need to enter **Edit objectives**) and again
inside **Edit objectives**. The searchable list narrows by title or board; choose an eligible root
initiative to map it. Its title appears in the objective's mapped list, and its work appears in
the flow beneath. To move or clear that objective, open the initiative and use the **Parent**
selector in its side drawer; the portfolio card itself offers no unmap button. The picker explains
that only parentless
initiatives can serve an objective; searching a nested initiative shows it disabled with **Nested
under &lt;top-level initiative&gt; — map &lt;top-level initiative&gt; instead**, so it is clear
which outcome to map instead. Archived initiatives are disabled as archived. An initiative serves one objective, so choosing one that
already serves another moves it; the row says “moves from …” before you commit. Mapping is
attribution: it never sets or changes a parent, does not count as WIP, and does not move a card.
Only users with `objective.write` see the direct **Map an initiative** control.

In **Edit objectives**, each mapped initiative also shows its kind, progress, the board that
carries it (team or program) and that board's name, how many direct children sit below it, and its
assignees. Clearing or moving its objective is done from its side drawer's **Parent** selector.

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
**Relationships** tab with one rounded **Roll up into** table: an indigo target row labelled
**Objective** naming the objective, its period and the portfolio board, with its **Rolls up to**
chain rows directly beneath it in the same table before **Parent**, each chain row naming the
initiative's type and kind. Choosing the target row opens the portfolio
board at that objective, from a team or program board as well as from another portfolio; on the
portfolio itself it scrolls straight to the objective's card. A root initiative keeps the
editable objective picker there; a nested initiative with no mapped ancestor gets no **Roll up
into** section at all.

**Read the risk.** Above the flows, **Portfolio at a glance** is one row per objective, grouped by
period: the period's window, how many initiatives are mapped to it, its completeness and the health
of those initiatives. The four readings — **No coverage**, **At risk**, **Watch** and **On track** —
are derived from the same rules the cards and the strategy map use, and every cell says its reading
in words as well as colour. Choosing an objective takes you to its flow below.

<img src="img/guide/portfolio-heatmap.webp" alt="Portfolio at a glance: three objectives by period with coverage, progress and health columns" width="1000">

*The heatmap is a reading, not a second report: one row per objective, with the period's window,
coverage, progress and health all derived from the work below.*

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
