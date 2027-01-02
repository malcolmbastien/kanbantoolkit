# Reading a board

A board has columns, a discovery flow where offered, one or more delivery cards flows, initiatives
that roll work up, a side drawer for the detail, and external dependencies for work that lives
somewhere else. Delivery readings — the Dashboard’s Initiatives and Needs attention readings,
Timeline, Planning, Flow and delivery rollups — ignore discovery options entirely. The Work map
keeps its delivery initiative connections delivery-only too, while people assigned to live
discovery options still appear together in one **Discovery** group. A team dashboard’s **Time in
column** reads the Discovery flow’s own option counts and ages separately, beside its cards flows.

<img src="img/guide/board-overview.webp" alt="The Team Atlas board with its discovery flow and delivery flows, each with its typed columns" width="1100">

*The flow families on one board: the board-owned Discovery flow and its delivery flows, each using
its own three fixed stages.*

## The fixed stages

Every flow has three fixed top-level columns, and they are fixed by its family:

| Flow family | Column | Stage | What it means |
| --- | --- | --- | --- |
| Discovery | **Ideas** | `ideas` | An uncommitted option, not yet explored. |
| Discovery | **Explore** | `explore` | An option being shaped and tested. |
| Discovery | **Ready to commit** | `readyToCommit` | Shaped work waiting at the commitment gate. |
| Delivery | **Committed** | `committed` | Work committed to a delivery flow, not yet started. |
| Delivery | **In Progress** | `inProgress` | Work somebody has started. |
| Delivery | **Done** | `done` | Work that is finished. |

Each Team and Program board owns one discovery flow; its delivery flows are its Initiatives flow
and its Cards flows (a Program has only Initiatives). A Portfolio has no discovery flow. The
column is the card's status. There is no separate status field to keep in step: moving a card
within its flow family changes its stage, and a card that leaves Done is open again. Only
commitment from Ready to commit crosses into a delivery flow, and delivery work can never be
dragged back into discovery. Delivery readings ignore discovery placements. A top-level column's
name is set in capitals one type step above its sub-columns, and a workflow header uses the larger
title step so it leads the columns beneath it.

The **Discovery** view reads as a warm neutral scratchpad: a subtle dot-grid canvas, a warm
parchment sub-nav bar with a 2px warm-stone bottom stripe and warm ink, deeper column
washes/headers and dashed column frames, the same amber **At limit** and rose **Over WIP limit**
WIP readings as Delivery, and a **Send to Delivery →** arrow action to the right of each option in
the **Ready to commit** column. The Discovery bulk bar moves options within discovery and offers
**Send to Delivery** when every selected option is in Ready to commit; it does not offer roll-up or
moving discovery options to another board. Discovery's sub-nav offers the same reading controls as Delivery — level of
detail, Connections, Activity, Filters (narrowing the options) and the Board menu's Edit layout
and Board settings — with the same handheld sheet; Activity and Filters keep the standard slate
and indigo control chrome used by the rest of the bar rather than the warm Discovery fill. Delivery
keeps its flat operational ground and solid column frames.

A column can be **split** into named cells, arranged in columns or rows. Every cell stays in the
stage of the column it came from. The top-level columns themselves are not added, removed or reordered,
and each flow keeps its family's fixed stages.
Every top-level column header wears its stage tint, whether it is a leaf or a split container. A
container at any depth — top-level or a cell holding a nested split — shares that stage tint and a
columns or rows layout glyph, while a nested leaf cell keeps the solid cell header. A board's
own initiatives workflow wears a slightly deeper stage tint on both header and background than
the cards flows, so strategic work reads apart; on a program board this is the primary sky-tinted
band, while its linked workflows — linked initiatives and cards alike — sit under a quieter
**Linked workflows** heading in an inset slate group with compact, non-sticky headers and the
lighter cards-flow stage columns. Only leaf cells take cards: a container header shows the no-drop
cursor and offers no gap, while a card lands in any leaf cell at any nesting depth.

A column's share of the row follows how many leaf columns sit **side by side** in it: a split into
columns adds its cells together, while a split into rows takes its widest row, because the rows
stack in the same horizontal room. A nested split takes shares for its own cells and keeps its
child columns inside its parent. Every leaf column keeps the detail level's minimum width — 112 px
at Mini, and 280 px at Compact, Summary and Full — one shared floor so changing card detail
never reflows the columns; a card is never squeezed
below its reading; the columns fill 100% of the board when those floors fit the window, and the
flow scrolls sideways only when they cannot. The board keeps a stable vertical scrollbar gutter,
so showing or hiding the scrollbar never changes the columns' width either. A folded sub-column counts as its narrow rail rather
than a leaf column, so folding it narrows its parent column and gives the freed width to the other
columns; a folded row no longer sets its parent's width, the widest open row does. Expanding
restores the share. At Mini the top-level stage columns keep their equal shares.

## Level of detail

Every board except a portfolio has a **Detail** dial in its secondary bar, beside **New card**,
**New initiative**, the **Board** menu's **Edit layout** and **Board settings**, **Activity** and
**Filters**: **Mini**, **Compact**, **Summary** and **Full**. A portfolio's objective inspector keeps its own fixed
reading, so no Detail control is drawn there on any width. The bar stays on one row when a side drawer narrows the board: the dial
becomes a button naming the current level, and the reading and design controls fall back to their
icons with the same tooltip and accessible name; the create buttons keep their words. The **Card**
and **Initiative** create buttons lead with a prominent plus icon as the add cue, with their words
naming what is added and no separate subject glyph. On a wide window the compact button opens a
small anchored menu of the four levels, not a full-width sheet. The **View** section of the Card
filters drawer carries the same detail choice beside **Sort cards**, **Group cards** and
**Density**: cards sort by manual order, priority, due date, recent change, creation or title, and
group into labelled, counted sections by priority or card type; **Compact** density tightens the
board's spacing. These per-board reading choices change only the drawing and are remembered in this
browser.

**Filters** opens the filter drawer from a single button with no count badge. The secondary bar
adds no Clear filters button, so its controls keep their positions as a filter turns on. The
floating **Filters active** notice appears centered at the top of the board once the drawer
closes; its Clear filters control is the one over the board.

On Full and Summary a card with a type wears the **Soft Tint + Cap** header: a `3px` saturated
cap in the type's colour over a tinted strip (`24px` at Full, tighter at `22px` for Summary) with
its `15px` icon and `11px` bold uppercase name on the left, and its status and priority marks on
the right. A chosen icon draws as chosen; without one a card type wears the default `Card` check-square
glyph in the entry's colour. The four seeded types
carry the guide tokens (User Story sky, Task slate, Bug rose, Spike amber); any other type colour
derives the same shape with contrast-safe text and icon tones. A type None card draws no cap or
strip; when priority is its only top-right mark it joins the title row, so no empty header strip
sits above the title. An initiative card wears its own rounded surface with a bottom stack, an uppercase
Initiative label and a cards count, and shows its category band when it has one. Hovering an
unselected wide initiative lifts the card and stack as one object: the back sheet fans out slightly
below the card with a shared shadow and deeper border while the card takes the ordinary hover
border. While the card is selected, the stack is hidden so the selection frame sits on the card
alone. The
name wraps rather than truncating, and Compact embeds the card's coloured type icon — or an
initiative's category icon or, when bare, its indigo Target — in a tinted left accent slice under
its 4px cap (no words), while Mini is a colour tile for a card and a smaller stacked Target tile
for an initiative; a blocked Compact row replaces that accent with the blocked mark so state
takes priority over type. Every card face insets its header, priority marks,
title and details 6px from its left and right edges. A selected card stands out with one
continuous indigo outline drawn above its header and footer inside its edge, a faint indigo wash
and a deeper shadow; the 3px type cap beneath takes the frame's indigo so no type-colour sliver can
show, and the frame stays inside the card so a column edge cannot cut it off. The single outline
keeps the rounded corners seamless. Selection adds no marker to the strip, keeping the card's own
elements uncluttered. A selected card uses that frame as its keyboard focus indicator instead of
adding a second ring, and an unselected wide initiative draws focus on the rounded card face. On a
selected wide initiative the stack sheet is hidden so it never hangs below or tints the rounded
corners of the frame.

- **Full** is the card described on this page — every field, badge and control. Its title is set at
  the title step, the largest text on the face; Summary and Compact step it down to body scale.
  When its cell lists exit criteria — its own or a parent lane's — the checklist sits in a new
  section below the card footer; each row ticks its criterion directly without opening or dragging
  the card. A lane's info tooltip describes only that lane's own policy and own criteria, so a
  subcolumn that merely inherits its parent's gate does not repeat them there. The info glyph
  itself takes its column stage's offset ink — violet for Ideas, amber for Explore, taupe for
  Ready to commit, slate for Committed, indigo for In Progress or green for Done — and is white
  on an over-limit header. [The stage colour style guide](stage-colour-style-guide.md) records
  the six families and their light and dark tokens.
- **Compact** is one line per card: a type-tinted left accent slice with its 4px cap and the type's
  coloured icon (an initiative always has one — its category's colour and icon, or the indigo
  Target when bare — plus a thin bottom stack cue), the title, a warning triangle where needed,
  an initiative's percentage, the due chip (its
  words show where the row is wide enough), and the first person with a `+N` count. Compact carries
  no exit-criteria marker; hovering or focusing the row opens the same reading layer a Mini tile
  uses, and the whole reading — type, parent, people, open dependencies, exit criteria and warnings
  — also sits in its accessible name. Long titles
  truncate; the card still opens, drags and takes the menu like any other. A blocked row takes the
  rose-50 card surface and folds the blocked state into the left accent — the rose-200 slice,
  rose-300 divider, 4px solid-rose-700 cap and rose-800 Ban glyph replace the type accent, with no
  separate Blocked pill taking width from the title. Its hover reading frames the popup with a
  rose-300 border and places a dedicated rose-100 Blocked callout under the title, with the recorded
  blocker reason when present; remaining findings stay in **Why it is marked**, and Blocked is not
  repeated there. The accessible name and hover reading still carry Blocked, the reason and the
  type name.
- **Summary** keeps the title in a tight `4px`-padded row just beneath its type header strip, its
  exit-criteria chip when its cell lists any, due date and people, with the chip, due date and
  people in the same footer band Full uses. A wide initiative gives its title row `4px` of top
  padding so the selected inset frame clears its content, leaves `4px` between its **Initiative**
  label and title, and the Summary footer keeps a compact `4px` top and bottom padding. When none
  of those is present, no footer band is drawn and the title row ends the card. An initiative also
  keeps its **progress bar** and percentage, without the item-count line; its title shares a row
  with the top-right marks, and the percentage sits beside the bar, so the Summary stays close to
  a card's own height instead of leaving blank rows. It carries no **warning words**: a small red or amber triangle
  marks that warnings exist, with their sentences in its title — and opening the card gathers those
  warnings at the top of the drawer, whichever detail level drew it, with each warning pill stacked
  above its explanation with a subtle divider so long text wraps inside the box; an initiative's
  affected cards sit beneath the reason and the box never repeats the board link. The description, tags, checklist,
  links, parent, age, priority, counts and warning badges are not drawn. A blocked card shows only
  its **Blocked** badge, with no warning triangle beside it.
- **Mini** draws each item as a small colour tile in a wrapping grid: the type's colour and one
  status dot in the top-right corner — orange-amber for a warning, rose-red when the card is
  blocked. An initiative keeps the same 24×24 hit area but wears a smaller stacked tile with a
  Target glyph (category-coloured when set, rose stack when blocked). On a wide window the three
  top-level columns of every flow share the board width equally,
  so the stage columns line up down the board; each keeps its header name shown in full, and the
  tiles wrap inside it. A long column name widens its column and a flow wider than the window
  scrolls sideways rather than clipping or squishing a column. A blocked card shows only the red dot even when it also has warnings; Mini carries no
  marker for exit criteria and no priority mark. Hovering or focusing a tile opens a reading card
  with the title and type, its priority when set, what it rolls up to, who is assigned (or
  **Unassigned**), the exit-criteria counts when its cell lists them, and the reason behind the
  dot — the same words the tile's accessible name carries. The layer is visual only: it takes no
  click, and it closes on a press, a scroll or when focus leaves. An **external dependency** tile
  opens the same way, with its state, home board and the cards here that wait on it.

Changing the Detail dial redraws the cards; it does not close the open card drawer or clear an
active card selection.

Small state changes carry short, one-shot motion with no bounce: a newly created item settles into
its lane, drawers slide in from the side, phone sheets rise from the foot, floating menus rise from
their trigger, a blocker callout and the blocked surface reveal when a card becomes blocked, the
Done stamp settles and draws its check when work completes, and progress segments glide their
width and colour. Closing a panel is instant, nothing loops, and reduced-motion preference makes
every change immediate. See [the stage colour style guide](stage-colour-style-guide.md) for the
palette those progress segments use.

At Full detail a team card's header strip keeps at most one status pill — **Unowned** or
**Blocked**, or the first warning — and at most one priority square. The **Blocked** pill is solid
rose with white bold uppercase text; **Unowned** is amber-100 with an amber-300 border and amber-900
ink. Further warnings sit in a quiet secondary row inside the body. An initiative card draws no
aggregate warning badges: its child pips carry each child's blocked or warning marker, and hovering
a pip names its warnings. When the card itself is blocked, **Blocked** is the only status there.

A card that waits on open work wears a **Waiting on N** pill on its parent row in the body at Full
detail; its title names up to two of the blockers. The count is open links only — a satisfied or
closed link does not count. At Summary and Mini the same door keeps the compact icon and number. A
blocker that is itself blocked or overdue gives the door an amber tone; the card's own **Blocked**
badge remains the hard stop, because waiting and blocked are different facts.

A Full card also names its open dependency links explicitly in a **Links (N)** section below the
footer and exit-criteria checklist. **Depends on** (*must finish first*, amber accent) lists the
open work this card waits on, then **Waiting on this** (*waiting on this card*, indigo accent)
lists the open work waiting on it. Closed and satisfied links stay in the drawer; if every link is
closed, the section is not drawn. Each row names the linked item with its current stage pill — an
initiative's derived stage or a card's column — and a small rose **Blocked** badge when the linked
item is marked blocked; a blocked linked item also takes a rose row edge. Hovering a row replaces
the native tooltip with a rich preview of the linked card: its title, priority, blocked reason,
type or category, people, deadline, tags, status, and home board and column. Moving off the row or
scrolling closes it. Pressing a row opens that item in the side drawer on the current board without
opening the card carrying the row; when the item lives on another board the drawer carries its
normal off-board notice and **Open on board** action instead of navigating away. The rows stay
readable but disabled on a locked or read-only card.
Summary, Compact and Mini do not draw the list.

At Full the body's last row carries the card's tags and sub-task progress on the left. The
**footer** is a white band under a quiet `border-slate-100` hairline: due date, lane age and
**Done** stamp sit on the left, and the external link chip and `24px` assignee avatars with a `4px`
gap sit on the right, with the tickable exit-criteria checklist as its own section below. The footer is drawn
when it holds any of those or people alone. At Summary the exit-criteria chip, due date and people
sit in the footer band — drawn only when at least one is there. The exit-criteria reading is amber while any criterion
is unticked and emerald once all are ticked; its title names the counts and what remains. A
blocked card gives up its type palette and takes the rose treatment across the whole face: its 3px
cap is solid-rose-700 and its type icon and label ink are rose-800, while the type name and glyph
stay visible; the card surface, body, footer and exit-criteria section are rose-50; the header strip
and blocker callout use the stronger rose-100; hairlines and the priority-square border are
rose-200; and the outer border is rose-300. The **Blocked** pill stays solid rose. A blocked Compact row takes
the same rose-50 surface and folds the blocked state into its left accent — rose-200 slice with a
rose-300 divider, 4px solid-rose-700 cap and rose-800 Ban glyph replacing the type accent, with no
separate Blocked pill. A card with nothing in its foot draws no band rather than an empty one.

A forward move a card cannot make because its cell's exit criteria are unticked springs back and
raises a visible notice above the board's foot — above the bulk bar while a selection is active —
naming the card (or the number of cards for a bulk move), the cell and the unticked criteria. Moving
a card backwards to an earlier stage is allowed. The notice dismisses itself after a short timer;
Dismiss, its X, ticking a criterion or opening the card closes it sooner.

The level changes only the drawing. The same items are in the same cells, with the same counts, WIP,
filters, search, selection, drag, card menu and keyboard moves. It is remembered in this
browser per board, not in the workspace. It is not a permission — a Viewer gets it too. **Board design
mode** always draws Full and disables the dial; Save or Cancel returns to the chosen level.

## The Work map

Every **team** and **program** board has a read-only **Work map** view between **Flow** and
**Archive**, at `?view=workmap`. A portfolio board does not offer it: its strategy map reads
objectives instead.

On a **team** board the map answers *who is working on what, and what are they waiting on?* It
shows the board's live initiatives, one **Discovery** group when someone is assigned to a live
discovery option on the board, the **people** connected to them, and live **external dependencies** on
other teams that their work waits on. It **abstracts cards**. A person is connected to an
initiative when they are assigned to the initiative itself or to a live delivery card that rolls up
beneath it on this board. A delivery card with no initiative ancestor on this board contributes
nothing, so a person who only works on such cards does not appear; cards never become nodes.
Individual discovery options never become nodes either: everyone assigned to a live discovery
option on the board connects once to the single Discovery group, so discovery-only contributors
are still on the map without one node per option and without option titles on the map or list card.
Archived work is left out, repeated assignments make one connection, and an account missing from
the directory reads **Former member**.

Cross-team dependency chains follow open upstream links from the team's initiatives and the live
delivery cards beneath them, through as many boards as the chain reaches, with a cycle guard. Work
on the current board stays local rather than becoming a blocker, and completed, closed or archived
dependencies disappear. Each external item is one rose/red **external dependency** node naming
its title, derived stage, owning board/team and kind (Team, Program or Portfolio) and its
assignees, or an **Unassigned** marker when nobody owns it; an unplaced blocker reads **No board**.
A solid rose/red dependency edge runs from the waiting initiative (or upstream blocker) to the blocker it needs, with a small chevron arrowhead at the blocker end pointing at the work waited on,
distinct from the amber Discovery group and its dashed pre-delivery treatment. Person-to-initiative
and person-to-Discovery membership lines stay plain because they have no direction. The graph is derived from the workspace's existing items, placements, assignments, decomposition
edges and dependency links — there is no Work map table, field, migration or saved layout.

On a **program** board the map is team-level. Its own live initiatives are the only initiative
nodes; each live team board with live delivery work beneath one of those initiatives becomes a
**team** node, connected by a plain solid **contributes** edge with no arrowhead. Live cross-team
dependency chains among that work (or from the initiative itself) become solid rose team-to-team
edges scoped to the program initiative that owns the work, with arrowheads pointing at the teams
depended on. A team inspector lists each other team once per direction in
**Team dependencies**, with a count when several dependency edges connect them that way; selecting a
row opens one dependency inspector for the team pair, split into a section for each direction with
its program initiatives, its waiting work and the work that waiting work depends on. Dependencies can run both ways
between two teams: the map draws one red connection per team pair and one clickable
**Dependencies** node on it, carrying the combined unique item-dependency count across both
directions and clear of the cards around it (work shared by nested program initiatives is not
counted twice). When dependencies run both ways the connection carries arrowheads at both ends; a
single-direction pair carries one at the team depended on. Choosing the node opens the same
direction-by-direction dependency inspector directly. Each work item opens in the normal drawer while the map stays team-level. Linked boards' own initiatives are not program initiative nodes,
archived work, sub-tasks and discovery options contribute nothing, and **no individual people,
assignees or avatars appear** anywhere in the map, list or inspector.

- **Map** lays the graph out as a small, deterministic force diagram: connected people, initiatives
  and teams cluster together, people spread across several initiatives sit between them, and
  unrelated work moves apart, so the shape of allocation and collaboration is visible rather than
  a pair of plain columns. Cards never overlap. A refinement pass then moves nodes to reduce edge
  crossings and keep edges from passing behind unrelated cards — including relocating one boxed-in
  card to a nearby clear pocket, or shifting a whole connected cluster when no single card can
  clear a crossing between clusters — and each edge bends
  around cards when its direct line would cross one. Dependency connections carry small chevron
  arrowheads at their target end (both ends for a program team pair that depends both ways), and
  the legend repeats an arrow cue beside **Depends on** only; contribution and person membership
  lines stay plain, and arrowheads follow their line's active or dim state. The Discovery group is a larger amber dashed
  card with a lightbulb mark and its people count; external dependencies are solid rose/red cards with a
  chain-link mark. A person's badge counts their connections, with Discovery counting as one.
  Selecting a person, initiative, blocker, team, the Discovery group or a program initiative lights
  its connections and recedes the rest. Work map open actions switch the card drawer to another work
  item without closing it, pressing the same open action again dismisses the drawer, and pressing
  elsewhere in the Work map dismisses it like the board's empty ground. Those Work map changes
happen together on click, never on pointer-down: pressing the empty canvas first leaves the
selection and drawer in place, and releasing clears the selection and drawer together. On a team board, the person inspector groups a person's
  connected initiatives, marking direct assignment with a compact **Direct** badge in the
  initiative header and listing the live work beneath each assigned to them, plus one Discovery row
  with the live option count when they shape options. An initiative inspector shows **Everyone
  involved** — the same reading as the Relationships tab, with each person's work beneath their
  name and unassigned leaf work under **Unassigned** — and any external dependencies it waits on. A
  blocker's inspector shows team, stage, owners or an **Unassigned** notice, its description,
  priority, dates, blocked reason and external link when present, plus an **Open dependency** action;
  it also lists the blockers it **Waits on** and the local or external work that **Requires** it,
  opening related items from their rows without leaving the map. Selecting the Discovery group names it with its people and live option
  count, lists each connected person as a selectable node with their assigned live options beneath
  their name (title and stage, in placement order), gathers live options with nobody assigned under
  **Unassigned**, and offers no **Open initiative** action. Selecting a listed person who is on the
  map switches to their links. On a program board, an initiative inspector lists the teams
  delivering it, its team dependencies and **Open initiative**, while a team inspector lists the
  program initiatives it contributes to, the teams it depends on and the work waiting on it. A
  selected initiative's **Open initiative** action opens its full item drawer beside the map
  without losing the selection or the Work map reading. The graph can be panned by dragging —
  including a right-button drag from anywhere on the canvas, even over a node — zoomed by wheel,
  pinch or the zoom buttons, and fit back to the surface; while a pointer pan or pinch is in
  progress the map follows the pointer directly, without easing, and transitions are dropped under
  reduced motion.
- **List** is the equivalent reading grouped by initiative, with the people on each and their
  allocation counts, any external dependencies the initiative depends on, and the Discovery group as one
  full-width card above the initiatives. On a program board it groups the same program initiatives,
  contributing teams and team dependencies without people. It carries the same search, selection
  and inspector, and it is the default on a phone; **Map** stays one tap away. On a phone the view
  sits in **More**, and the map keeps a fixed surface so panning it never scrolls the page.
- **Search** finds a person, initiative, external dependency, team or the Discovery group; search also
  matches a blocker's team, assignee and **Unassigned** word. Matches and their links stay lit while
  the rest recede. Pressing Escape clears the search first, then the selection; clicking empty map
  space also clears the selection.
- With no live initiative and no Discovery group on a team board, the view says so and explains
  that delivery cards without an initiative parent stay off the map; a program board with no own
  initiatives says linked-board work alone does not fill its map. Nothing in either view edits the
  board.

## Search: a jump and a reading

There are two searches, and they answer different questions. The field in the top bar is a **jump**:
type a word, see matches from every board, press Enter, land on the card. The **Search** tab in the
board's view switcher is a **reading**: it searches only the live work this board carries, keeps the
result set in front of you, and shows the metadata a reader needs to judge a row without opening it.

With no query, the board Search view lists that board's live cards and initiatives, paginated,
without a summary line or match excerpts; the same filters, saved views, quick filters and
**Stage** control narrow that list. Typing a query narrows it further and brings back the result
summary and match excerpts. Navigating between a board's top-nav views clears every active card
filter and the Search query, so filters never follow between the Board view and Search or another
section, and switching boards clears them as well. The top-bar finder's **Search this board**
action still opens Search with its words and no active card filters. A board with no live work,
or filters matching nothing, says so instead of drawing an empty table.

The query searches titles, descriptions, external-link labels and comments — reading inline card
and teammate references by their `#Title` / `@Name` labels, never their stored ids — in the same
words the top-bar finder uses. A comment the browser does not hold is asked of the server, scoped
to this board's work; a static deployment searches what it has. Archived work stays in the
Archive, which has its own search — this view reads live work only.

On a **portfolio** board, Search reads the entities that board manages rather than cards: one row
per objective with **Objective**, **Key results**, **Period**, **Progress**, **Health** and
**Initiatives** (a row list on a phone). The query matches objective titles, key-result statements,
descriptions, period names and mapped initiative titles, and shows the matched field with its
excerpt. Its filters are **Period** and **Health** (**No coverage**, **At risk**, **Watch**, **On
track**) with matching counts; card filters, quick filters, saved views and the card table do not
appear. Choosing an objective returns to the board with that objective focused and selected in the
rail, moving to its period when needed. The query stays in the URL as `?view=search&q=…`.

The board's filters and query share one labelled block: the header carries **No filters** or
**Filters active** with **Clear filters** at the top, then the **Saved views** row, the query
field with its summary and hint, the **Quick filters** chips (**My items**, **Urgent**,
**Blocked**, **Due soon**, **Unassigned**) and eight aligned fields for type, person, priority,
tag, initiative, time in lane, created and last updated, then separate **Stage** and **Signals**
rows. The query is an active filter; **Clear filters** clears the query, property filters and
stage without deleting the saved entry. When a saved view matches the active filters and reading
choices, the **Saved views** control itself shows that view's name (truncated if long) rather than
drawing a second saved-view label. Type, Priority, Tag and Initiative open styled lists showing
card-type marks, priority chevrons and tones, tag colour/icon marks and initiative category marks
(or the Initiative type's rocket mark when a category is absent), and the selected trigger wears
the same mark. Every filter dropdown shows how many matching items each choice holds under the
current query, stage and other filters, ignoring that field's own filter; its **Any** or **All**
choice counts every item matching the other filters, and counts align in one right-aligned column
with a reserved check slot so selection never moves them. Sub-task items are left out of Search
and its Type choices. The **Saved views** menu opens the board's saved views (and shared ones):
apply one, mark it **Active**, update it in place with the current filters, query and reading
choices, copy its self-contained link, delete it with the same confirmation as the drawer, or
choose **Save current view** to reveal the name field and save the active view. Each saved-view
row shows how many cards the view itself matches (and in Search, how many live items its stored
text and filters match, independent of the current query, filters, reading choices and stage),
reading 0 when nothing matches. A saved view includes the current Search query as its text
filter, and applying it restores that query and the board's reading choices; sets saved before
the query existed apply their property filters and clear the query. The person field searches the
workspace and keeps chosen people as removable chips — with **Unassigned** beside the picker and
results capped with a type-to-narrow hint — matching the Card filters drawer. Quick filters in
Search are the same additive chips as the drawer, with **My items** disabled until a current
person is known. **Signals** are blocked, overdue, due soon, late start and unowned. On a phone
the saved views row and query stay visible while the filter controls and quick chips stay folded
behind **Filters** until it is asked for; that toggle shows the same status and the active saved
view's name without opening the controls. Deleting the active saved view clears the active
filters, Search query and stage, while deleting another saved view leaves them unchanged. **Copy
link to this view** and a saved view's share control copy a link carrying the Search place, stored
query and view snapshot; opening it in another browser restores the same view and consumes the
token from the address. Role-scoped shared views stored on an instance are out of scope.
The table splits **Type** and **Name** into separate columns, so every title starts at the same left
edge whatever the type label's width; the Name column shows the title with a marked excerpt when
the hit came from the description, link or comment, while **Blocked** sits with **Status** ahead of
the status pill rather than beside the title. The remaining columns are people, priority, due,
created and tags. **Due** shows only a card's due date (or **—** when it has none), never days in
lane; due chips stay on one line. Results are ordered by relevance with board order breaking ties,
and there is no sort preference; a page holds 50 rows. The Search scroller reserves a stable
scrollbar gutter so the filter card and table do not shift sideways when a query or filter changes
between a short and a scrolling list. A row is a way in: the title opens the card
in the side drawer, and the search stays behind it.

The query is part of the link (`?view=search&q=…`), so back, forward and a shared URL all restore the
words. <kbd>/</kbd> focuses the search field while the view is open; <kbd>↑</kbd>/<kbd>↓</kbd> move
through the rows and <kbd>Enter</kbd> opens the one in front. Typing words in the top-bar finder and
choosing **Search this board for “…”** hands the query to this view.

<img src="img/guide/board-search.webp" alt="The board Search view for Team Atlas with the query signup, filter controls, and a results table showing type, status, people, priority, due, created and tags" width="1100">

*The review table: the board's own live work, its filters, and the metadata that lets a row be
judged before it is opened.*

## Connections

The **Connections** toggle in the secondary bar draws the board's relationships over the work.
Turning it on or off is a reading of the board, not a click away from the card being read: it does
not close the open drawer or clear a selection. A portfolio board never offers the toggle or the
drawer's card-scoped button and draws no connections between initiatives: its focus is how
initiatives roll up to objectives.

- **Hierarchy** — a parent → child decomposition edge, as a solid blue string with a circle where
  it leaves the parent and an arrow at the child.
- **Dependency** — a waiting item → blocker link, as a solid red string with a circle where it
  leaves the waiting item and an arrow at the blocker. Read it as **“this (circle) waits on that
  (arrow)”**.

Card mentions written in descriptions are context rather than edges: they are listed in the
card's **Relationships** face and are not drawn as board strings.

Strings leave the source near its bottom-left corner, inside the card rather than on the border,
and land just inside the target's nearest edge. Several strings on one card fan out from the same
start, so two children or two dependents never draw over one another. As a flow scrolls sideways,
its strings always stay drawn and follow their cards, including when an endpoint scrolls outside
the flow's visible area; the overlay clips at the board's content edges.

A card's drawer has a **Connections** button. On the card's own board it narrows the lens to that
item's own strings — its parent and children, and any blocker or dependent either way — while the
board stays whole. A card that lives on another board is read-only here and keeps the button
disabled until it opens on its own board, with a title saying to open it there; the board-wide
toggle still reads every string the surface renders, including cross-board linked workflows and
the external dependencies band. A card with no hierarchy or dependency connections anywhere in the
workspace also keeps the button disabled, with a title saying it has no connections. Closing the
drawer or opening another board ends that item reading; the board-wide toggle still controls every
string on the board.

Only edges with **both ends rendered on the surface** are drawn, including cards from linked
workflows on a program board. A card that is archived, filtered out or in a folded flow has no
element to connect to; attribution to an objective is not a card-to-card edge. A live **external dependency** link is included: it is the same dependency
string, running from the card here that waits to the external dependency card below — circle on the
waiting card, arrow on the external card. A resolved external dependency has no card in the
three-stage dependency workflow, so it draws no string. The strings sit above the workflow headers,
never take a click, and are `aria-hidden` — the dependency counts, the external dependency cards
and the drawer already say the same relationships in words.

The view is off whenever a board is loaded; it is a reading asked for now, not a permission or
workspace data. Turning it off leaves every card and placement untouched.

## Multiple cards workflows

A board has exactly **one initiatives flow** and **one or more cards flows**.

- Each cards flow is its own set of the three delivery columns, with its own name, its own WIP
  limits and its own place in the stack. The flows are drawn as bands, one below another, not as
  tabs. Two columns named Committed can then be seen to mean different things.
- A card belongs to exactly one cards flow. Dragging it into another flow is a move: the target
  flow's columns and WIP limits apply, and the card keeps its identity and history.
- **Edit layout** is where a cards flow is added, copied, renamed, reordered or removed. A flow can only be
  removed while it is empty, and while another cards flow remains. On a **team** board the initiatives
  flow can also be renamed in place; its typed sections stay fixed, and a coordination board keeps
  the standard heading.
- A team board's **WIP enforcement** is board-wide, so a card moved from elsewhere follows the policy
  of the column it lands in. A program board makes no cards flow of its own and offers no WIP
  enforcement setting; its linked cards bands follow the owning board's policy. A new card is made from a workflow's own Committed cell, or from the board's
  secondary bar with its workflow chosen. The Flow view can be narrowed to one cards flow, and to one card type
  within it. On a **program** board, Flow instead compares the linked workflows at a high level,
  one cards workflow or initiatives workflow at a time over the same window, without the team
  screen's detailed charts.
- An initiatives section can wear the same amber count and rose warning when the initiatives rolled
  into it reach its WIP limit. Unlike a cards column it never holds a move: the limit warns about
  the view leaders read, while the work below stays free to move.
- A **template** captures the design of a **team** or **program** board. A team template keeps its
  cards flows — their names, columns and limits — and the initiatives flow they roll up through; a
  program template is its initiatives flow, whose sections are fixed and whose cells are the design.
  The initiatives flow is always fixed at the top, above every cards flow, and a template carries
  the board's initiative categories. A **portfolio** tracks objectives, coverage and the three typed
  columns rather than holding a design, so it is never a template.

Each flow's header stays on screen while its columns scroll. The initiatives and external dependency bands behave the same
way. A cards
flow lines up with the bands above and below it, and a wide flow takes the width its columns need.
When a workflow's columns extend past its visible width, a soft edge fade scrim and a round
chevron signal vertically centered on the row mark the edge that has more to see; it appears on
the left once the row is scrolled, clears when that edge is reached, and waits on a handheld
screen where the header's column strip already names every column.

A workflow's chevron folds that whole band away to its header: the name, the count and the controls
stay, and the columns give their room to the workflow below. Opening it brings the header to the top
and the columns back underneath. The initiatives, cards and
external dependency bands each fold on their own, and the state is a view choice rather than an edit.

Every column and sub-lane folds too, at any depth: a top-level column or a subcolumn such as Dev
or Test under In Progress becomes a narrow vertical rail, while a row sub-lane of a rows split
becomes the same strip laid horizontally: inset from its column with all four accent borders and
rounded corners, its count to the right of its name. Both wear the stage or WIP accent tint, expand
chevron, count pill and name; the last open row above takes any remaining height so a folded last
row sits at the bottom with the same inset as a folded column. Folding a sub-column also gives
its width back to the columns beside it, and folding a row leaves the width to the rows still
open. Expanding one gives its cards, cells and share back.

Each workflow can also carry an optional line under its name — what the workflow is for, in the
board's own words — and its own colour and icon. In **Edit layout** the line is edited in place
beside the name: Enter or a click away saves it, Escape reverts, and the clear control removes it.
An editable workflow's mark and name are one control in Edit layout: a persistent dashed indigo
outline, soft tint and single pencil cue make it read as editable before any hover, and hover or
focus deepens the outline. Pressing it opens one combined popup with a Name field, the colour
presets and the icon choices; there is no separate rename button or second icon control beside the
title. Colours and icons update the mark at once and keep the popup open, Name commits on Enter or
blur, and **Done**, Escape or an outside press closes the popup. Wheel or scrollbar movement inside
keeps it open; at desktop heights the full panel fits without a scrollbar and only a short window
scrolls it internally. Fixed-name bands — a program board's
standard headings and linked bands — use only their mark for colour and icon. A workflow with no
line shows only its name and count; without a custom icon a cards flow wears the default Card
check-square glyph and an initiatives flow the default Launch rocket glyph in the workflow's
colour, and choosing Default icon returns to it. The mark sits in a 20px slot with a 16px glyph, so
it reads at the title's scale rather than as a small accessory.

## The side drawer

Clicking a card or an initiative opens the **side drawer** on the right; the board stays visible
beside it. A **portfolio** board is the exception: it opens no card side drawer and keeps its focus
on the objectives and mapped initiatives, with a mapped initiative's board-origin button or an
issue's title link opening that item on its own board and in its drawer there. The same drawer opens
from search, the dashboard, the timeline and the archive. On a
wide board, clicking the board's own empty ground dismisses whichever side drawer is open — a
card, **Card filters** or **Board activity** — while a press inside the drawer leaves it open. Its
header puts the type chip, when the item has one, on the utility row with watch, **Connections**,
**More** and Close; no board chip or Open on board button sits beside it, and the type label stays
whole rather than clipping when the row is narrow. When the card is not on the page the reader is
looking at, a full-width notice under the title names its board and says how it is showing here —
in a linked workflow on a program board, as an external dependency, as a card the current board
does not show, or opened away from a board. A card whose own board differs from the board in front
of the reader is **read-only** until **Open on** takes the reader to that board: fields, fields'
actions, comments and **Connections** are closed, and the notice wears a lock-marked **Read-only**
badge and says to open it there to edit, so its tags and type are never edited against another
board's vocabulary. A card opened away from a board that still lives on the selected board stays
editable; on the selected board's **Timeline** no off-board notice appears at all. The **Open on**
button with an external-link icon is the one place that opens the card on its board. The title
sits below with **Mark blocked** beside it,
wraps onto more lines when it is long, and an untyped card leaves no blank band for the missing
chip.

- **Overview** opens with a compact **Details** summary at the top: status and column, priority,
  type for a card, parent, people, and — when set — tags, target window, due date and external
  link.
  When the due chip reads a relative day — how many days overdue, due today or due in N days — the
  summary shows the absolute due date beside it as well.
  The summary shows only populated facts; **Expand** / **Collapse** replaces it with the editable
  version of those facts in the same order and labels, plus unset fields and the read-only
  **Created by** record, with nothing repeated. The creator is never shown in the collapsed
  summary. The fields keep their order: status and column, priority and type sharing a
  row, parent, people, tags, target start and target end, due date, external link and the
  creator. Description (a rich editor with a formatting toolbar and Markdown shortcuts),
  sub-tasks, exit criteria and files follow directly below the Details card. Chips, warning labels and other controls do not select their
  text, so pressing one never leaves a highlight, while field values and card prose stay copyable. In the expanded fields, on an initiative status spans the row and priority shares
  the next with its category, just as priority and type do on a card. The description formats in place and still stores Markdown; typing `# `,
  `- `, `1. `, `**bold**` or `` `code` `` formats as it is typed. Typing `@` tags a teammate and
  `#` opens the card picker at once — with no query it lists the active cards on the board in view,
  excluding the card itself, and typing searches every matching active card across the workspace;
  archived cards are never offered. Escape closes just the picker, and `# ` at the start of a line
  still starts a heading. Each choice is an inline chip showing the target’s current name or title,
  surviving a
  rename. A card chip draws a small card mark, its title and a status badge for the card’s current
  derived stage — Ideas, Explore, Ready to commit, Committed, In Progress or Done — following moves and, for an
  initiative, its rollup; no status is stored on the reference. Clicking a card chip opens the
  referenced card on any board. A deleted target keeps its saved label and draws no status badge,
  and a card archived later stays readable. Inside the expanded fields, **Target start** and **Target end** sit side by side as
  the plan a management surface reads; their dates must be real days and start must be on or before
  end, with a reversed pair refused and explained beneath the fields. On the next row **Due** puts
  its label and explanation in the left column and its date, with the due-soon or overdue chip
  beneath it, in the right column under **Target end**, stacking on a phone. The due date is the
  one day the work is promised for, the date the **Overdue** and **Due soon** filters and every late
  badge speak about. A passed due date is never a block: it is a chip, and it
  clears when the day is moved or the work is done. A due date before the plan is only a warning,
  **Due before target**, naming the planned start when it precedes both target dates and the
  planned finish otherwise. A blocked item leads with one **Blocked**
  callout under its title, carrying the blocker reason and **Unblock**; the warning summary below
  counts only the other findings, so the blocker is not repeated.
- **Relationships** leads with a **Rolls up to** table for the objective the item connects to
  — its indigo target row reads **Objective · period**, names the objective and links to its
  portfolio board, with the **Rolls up to** chain rows directly beneath it in the same table,
  each naming the initiative's type and category (or the editable objective controls for a root
  initiative). When an item serves no objective its chain, if any, stands alone under the same
  **Rolls up to** heading; with neither there is no **Rolls up to** section. Its rows carry a subtle upward trail
  of chevrons and a rail, reading from the current item up toward its root, and the current item's
  type line is left blank when its type is None. A parented item shows its parent once, as the
  last ancestor row of that chain, and every board link in the table — the objective row's and
  each ancestor row's — aligns at the same right edge. Relationships has no separate **Parent** section and no parent or objective controls: the
  **Parent** selector in Overview's expanded Details is where a parent or objective is chosen, and its **No parent**
  clears either. A card's selector lists initiatives only; an initiative's also lists objectives. A
  discovery option has no **Parent** selector and its card menu disables **Set parent…** and
  **Remove parent** until it is committed. The work below follows. For
  an initiative **Progress below** is a detailed view of the progress bar — its percentage, item
  and stage counts and the waiting/working/finished split, followed by the planned and actual
  dates — before the direct children; risks and warnings stay in the drawer's warning summary
  rather than repeating as filters here. After the direct children, **Everyone involved** gives a
  plain aggregate list of the people assigned to the initiative or to the work below it, with the
  work each person carries and unassigned leaf work at the end. A card's Relationships shows its
  own chain and dependencies, and no **Breaks down into** section: only an initiative can be a parent,
  so a card never breaks down into anything. A dependency links two delivery items and
  says one waits for the other. It runs **across** the hierarchy, never along it: a card cannot wait on
  its own parent or on anything below it. Discovery options carry no dependencies in either direction
  and no parent; organize them with types and tags until they commit to delivery. Parent and
  dependency pickers never offer discovery options, and a discovery option's Relationships tab shows
  no **Dependencies** controls. A link that would close a loop is refused rather than
  corrected. The picker is a searchable list that offers only the items the link would be accepted
  for: active work. An archived item — completed, cancelled or discarded — is not offered as a dependency, and an archived item
  cannot be given one. A parent link still points only at an active initiative, and the selector
  may also choose from the boards its bands show.
  In **Dependencies**, **Depends on** lists what the item waits for. A linked dependency item
  that is marked blocked keeps its one ordinary row, which takes a pale rose surface and a rose
  **Blocked** badge with the reason in its title instead of appearing again in a separate notice.
  **Add a dependency** sits directly beneath **Depends on**; **Waiting on this** follows. The
  card's own **Waiting on** warning on Overview lists its open dependency items as selectable rows
  with title, stage and blocked marker, rather than inlining their titles in prose. A dependency
  is a plan, not a block. It never stops a move, and it clears itself when the item it waits on
  reaches Done. **Card mentions** are derived from the descriptions: **Mentions** lists
  the cards this description references, and **Mentioned by** lists cards whose descriptions
  reference this one, with the matching sentence as context. A card mention is context, never a
  hierarchy or dependency: it changes no status, rollup, WIP or flow, and removing the reference
  removes both directions.
- **Comments** is the conversation about the item; write at the bottom of that tab. A comment is
  Markdown and `@` mentions a teammate. A description tag also appears under **Mentions** in that
  person’s **My work**, marked **Description** and opening the card on **Overview**.
- **Flow** is the drawer's reading of time, and it sits at the top of the **Flow & History** tab rather than in
  Overview. It is derived from the card's own moves, not
  from a field somebody keeps up to date. Three numbers lead: **Open** (or **Lead** once the card
  has stopped), **Cycle** from first entering In Progress, and the current cell — or
  **Delivered**/**Filed** with the day it stopped. Below them the same section draws the stage bar
  and rows: the scope, the waiting/working/finished split, blocked time in detail, the last move,
  the board's p85 when the sample can carry it, and the caveat when the log begins after creation.
  A delivered card's clocks stop at delivery and a filed card's at the archive. The drawer reads
  the whole log, not its first page, so an age is never under-reported behind a shorter page.
  An initiative has **no cycle of its own**: its section and progress are derived from the work below.
  Its Flow section, at the top of **Flow & History**, shows **Progress**, **Items done** and **Open** as
  three numbers, then the distribution of the work below, the oldest open item, and one quiet line for
  blocked/waiting/unowned work or the last movement of its children. When the child history is not loaded it says
  **Movement not loaded** rather than treating the initiative's creation as a movement, and there
  is no section-age clock until the work below can support one.
- **Flow & History** is the item's own record of changes: every move, edit, exit-criteria tick,
  block and link, with who and when, the author's photo, and — for an agent token — its name and
  provider mark.

Opening a card also brings it into view: the board scrolls the card into the middle of what is left
beside the drawer. A card already in view is
left where it is.

The drawer is where editing happens. Opening a card takes its pen, so a card somebody has open is
locked to everybody else: the drawer shows who has it, and the fields stay closed to you until they
close it. You can still read it and move it around the board. A Viewer, and an archived, cancelled or
discarded item, are read-only. A Viewer can still comment in **Comments**, but an archived item accepts no
edits or comments.

The **Connections** button in the drawer narrows the board's connection lens to this item's own
strings. Opening an item does not start that reading — the button is the way in — and an archived
item does not offer it.

People are chosen from the workspace's own directory, shown with their photo or their initials. Typing
a name searches that directory. The picker never creates a person, because an account arrives by
invitation. <kbd>Escape</kbd> closes the drawer.

<img src="img/guide/card-drawer.webp" alt="The card drawer for Rebuild the signup form, with Overview, Comments, Relationships and Flow & History tabs" width="420">

*The drawer is the card's own page beside the board: fields in Overview, the conversation in
Comments, lineage in Relationships and the Flow reading and record in Flow & History.*

## Board activity

**Activity** in the board's secondary bar opens the board's own stream on the right. It is a
reading of the board, not a second copy of a card: a card made, changed or deleted, and a change to
the board's design or workflows, in one list with who did it and when. Changes made by an agent
through `/api/v1` are recorded here too, carrying the token name and its provider mark beside the
person's photo. A card's many changes are
one **updated** row rather than a field-by-field diary — that detail belongs to the card's own
**Flow & History** tab — and a card still on this board is a link into its drawer. A card that has since left
the board is named in place without a link; a **deleted** card leaves the event and nothing else:
no title, no assignee, no snapshot, and its earlier rows lose the reference too. Board design
changes read as a sentence — a lane split, a workflow added, a WIP policy changed.

Events are grouped by the day they happened and read newest first; **Load earlier activity** pages
back. The standard side panel holds one thing at a time: opening Activity closes an open card or
Filters, and opening a card from Activity replaces it. **My work** is a second sidebar and stays
open beside it. A board made before this stream
existed starts empty and says so, pointing at each card's Flow & History tab rather than inventing events.

<img src="img/guide/board-activity.webp" alt="The Board activity drawer beside Team Atlas: Today's card creation, card update, design change and an anonymous card deletion, each with actor and time" width="420">

*The board stream beside the work: card changes summarise as updated, a design change is a
sentence, and a deleted card is never named.*

## What an initiative shows

An initiative is the outcome above the cards. It has no status field and no estimate of its own:
its status is read from the work below it, and its size is the number of items below it.

<img src="img/guide/initiative-rollup.webp" alt="An initiative card for Signup redesign showing three child pips, a row of discrete item progress bars in done and in-progress colours, and the people on it" width="640">

*An initiative card: the pips are its direct children, the discrete bars are its delivery items by stage, the percentage is the share of the work below that is done, and the roll-up label says what it rolls up to.*

### Card pips

The small coloured squares across an initiative card are its **direct children**, one pip each, in
the same order as the progress bar below them: **Done** (green), **In Progress** (indigo), then
**Committed** (slate).

- A pip is a way into that child: clicking it opens the child and, on a board, brings it into view.
  If the child's workflow band or a column above its cell is folded, opening the pip unfolds it.
- Hovering a pip shows a small reading of that child without opening it: its status, title, type and priority,
  people, deadline, tags, and the board, workflow and column it sits in. The reading is visual only — it takes no click and closes
  when the pointer leaves; the initiative's own panel remains the keyboard path to every child.
- Pips are direct children, not every descendant. The work beneath a child is behind that child's
  own card.
- The card's **Connections** door scopes the Connections lens to that initiative's hierarchy and
  dependencies without opening the side drawer, so the board's cards stay in view; pressing it
  again clears the scope. It counts **open dependencies only** — the children are already the pips,
  and a done or archived child is not a live wait.
- A blocked child's pip **becomes** a rose alert box with a centred ban mark; a child with a
  warning — overdue, due soon, late to start, stale, unowned in progress, or an initiative flag —
  becomes an amber box with a warning triangle. Risk supersedes the stage colour on that pip: the
  shape says "look here" first, and the hover reading still names the stage. A blocked child shows
  the blocked box even when it also has another warning, and the pip's accessible name says which
  it is. Hovering puts the blocker reason and the **Warnings** section directly under the title, before
  the card's facts; both use the same words as the
  child's card.
- Up to 12 pips are drawn; beyond that a **+N** says how many more there are. Completed filed-away
  children still count, because their work is part of what was delivered; a cancelled child is not
  drawn as a progress pip, and the drawer lists it with its cancelled outcome. The initiative card
  does not repeat the count on its face.

### The progress bar

The percentage and the bar beside the pips are the same number: the share of the **delivery items
below** the initiative that are done. On the card face at **Full** and **Summary**, the bar is a
row of equal, separated dashes — **one dash per delivery item**, in the order **Done**, **In
Progress**, **Committed** (and legacy **Backlog** when present). The increments show the
initiative's size at a glance as well as what is finished, rather than collapsing the plan into a
single fill. Every item counts once — however many levels of decomposition sit above it — and an
archived item that was completed still counts, so filing away finished work does not lower a
parent's progress. **Cancelled** delivery items and **discarded** discovery options are not in the
counts at all — dropped without claiming the work was finished — so they cannot flatter the dashes
or the percentage. The bar's title and accessible name carry every count. The dashes use the
unified stage palette in lighter progress segment tones: green for Done, indigo for In Progress and
slate for Committed — the same three families as the **Cumulative Flow** diagram in the Flow view
and the Delivery columns themselves. The child pips beside it use the same palette.
At **Summary** the dashes and percentage stand without an item-count line; the count stays in the
bar's accessible name and in the drawer's reading. Under the drawer's **Relationships** tab,
**Progress below** keeps the continuous stage-share bar over the same counts, in the same order and
palette.

On an initiative the due date, **Done** stamp, tags and people sit in the footer band, with a
saved external link at the right beside the people; a regular Full card keeps its tags and
sub-task progress in the body meta row and puts its due date, lane age and **Done** stamp on the
left with its external link and people on the right of the footer. On regular and initiative cards
alike the people sit in the footer at **Summary** and **Full**, below an initiative's progress
reading; a foot band is drawn when the people are the only thing in it.

The denominator is the delivery leaves below the initiative; discovery options never enter it. An
initiative with no delivery leaves has no percentage bar, which is a different fact from 0%.
**Done** on the card means every delivery leaf below is done.

### The Hierarchy reading

An initiative's **Relationships** tab reads its work below in this order:

- **Progress below** is the detailed view of the progress bar: the percentage, the `done of
  total` count and the three delivery stage counts, with a bar that carries no meaning on its own — the
  numbers beside it do. It shows no separate item-count line, grouped waiting/working/finished
  text, warning or risk chips, or child-list filter; risks stay in the drawer's warning summary
  and on the cards themselves.
- **Planned dates** follows Progress below and sits above the children: the envelope over their
  target windows — the earliest target start and the latest target finish, beside the
  initiative's own target start and end. A due date is a promise; it is never used as a plan
  date.
- **Breaks down into** follows the plan: the direct children as one flat list in stage order,
  with no stage sub-sections or leading dots. Each row puts its title above its issue type and
  category, matching the chain, and wears a badge for its current status. Every direct child is always listed, and the whole row is a link to that item: it opens in place on the same board, or on the child's own board with its drawer open when it lives elsewhere, where its board also shows as an away chip with an arrow.
- **Everyone involved** follows **Breaks down into** as one plain aggregate list — no map, graph or
  view toggle. Each person assigned directly to the initiative or to any work below it appears once,
  with the work they are assigned to beneath their name. Leaf work with nobody assigned is gathered
  under **Unassigned**.
- **Actual start** and **Actual finish** appear only when the move history can support them. The start
  is the earliest commitment among the delivery items; an item still in discovery has not started, and a
  history that was not loaded says **Not loaded** rather than inventing a date. The finish is shown
  only when every item below is done and every one carries a resolved stamp; otherwise it says **Not
  finished**.

<img src="img/guide/hierarchy-reading.webp" alt="An initiative's Relationships tab with Progress below, Planned dates, and the flat direct-children list with status badges" width="420">

*The hierarchy reading: progress and the plan above the whole direct-children list, with Everyone
involved below it.*

### Roll-up and automatic movement

An initiative's **section** is derived from the same rollup:

| The work below | The initiative reads as |
| --- | --- |
| Every delivery item Done | **Done** |
| Anything started | **In Progress** |
| Delivery work committed, or nothing below | **Committed** |

The initiative therefore moves between **Committed / In Progress / Done** by itself when delivery
work below changes; discovery options below it are ignored. You do not drag it across a section boundary; dragging arranges it *within*
its section, and a move that would cross a section is refused. While it is in the air every card
under the pointer gives way to its cell, so another section shows the no-drop cursor even over a
card there, and a cards workflow refuses it the same way over all of its area, cards included; a
section that accepts it shows the grabbing hand. If its saved cell belonged to another section, the
board draws it in the derived section rather than in the wrong column.

A parent is a hierarchy edit, not a way off the board: an initiative that is given a parent on the
same board keeps its own card and the cell it was arranged in, and the parent's pips count it among
their children. **Set parent…** in the card menu forms the same edge by pointing: every visible
initiative the rule accepts lights up, including a linked band's initiative on a programme board.
While a parent or child pick is active, the card menu does not open; choosing a target, Escape or
Cancel ends the mode and gives the menu back.

## Dependencies from other boards — linked work

Some work waits on something that lives on **another board**. The **Dependencies from other boards** section
below the cards is where that edge is read. Its header wears a warm amber ground and border and a
fixed chain-link mark instead of a board flow's coloured icon, so the section reads as an external lens
rather than another lane tree. The boundary workflow is not customizable: it has no colour or icon
picker even in **Edit layout**.

<img src="img/guide/boundary-workflow.webp" alt="The dependencies-from-other-boards workflow, with live external items in their stages and the cards here that wait on them" width="1000">

*The section is a lens over external work: the item is shown in the stage its own rollup gives it,
and the cards here that still wait on it are named beside it.*

- It appears only when at least one card on this board has an **open** dependency on an item placed
  on another board.
- The external item is shown in the column its **own rollup** selects, on its own home board. It is
  not copied or moved here, and it is not a placement: it creates no WIP, no card count and no
  rollup on this board. The workflow has two live stages — Committed and In Progress —
  and no **Done** column: a dependency whose own work is done is resolved and leaves the band.
- Each entry names the home board, its open state, and the cards here that still wait on it. A card that waits
  wears a **Waiting on N** door at Full detail, or its compact count at Summary and Mini — here or on
  another board; the
  card's panel names them. Selecting that badge opens the card's **Relationships** tab and scopes the
  **Connections** lens to that item; selecting the same badge again closes the drawer and ends the
  reading. Selecting a dependency card highlights its dependents.
- External dependencies are a compact summary list inside each stage, not full card chrome, at
  every board **Detail** level. Each compact row names the dependency title, its type or category
  identity when present (with a slim colour strip), its home board, the **Waited on by** count, up
  to three waiting-card links with a **+N more** count, and an **Open** action. Selection and the
  **linked** badge work at every level; the badge wears the same connector icon as an initiative
  card's connections badge. The row never renders a full card header, footer or Mini hover layer.
- Selecting an external dependency card — the one wearing the **linked** badge — draws the same
  dependency string the Connections lens draws for each open link: from the card here that waits to
  the external card, with the circle on the waiting card and the arrow on the external card. It also
  highlights those dependents without dimming the rest of the board. Nothing is drawn at rest, and
  the string is a reading aid, not a control. A resolved link has left the band, so it has no card
  and no string.
- The section is a **lens**, not an editor: nothing can be dragged into it, and the only way to move
  the external work is to open it on the board that owns it.

The entries have two open states, used to order the band. The state is not repeated as a badge on
every card: being in the external dependencies workflow already says the work is a dependency.

| State | What it means |
| --- | --- |
| **Open · live blockage** | A card here has started and the external item is not done. It is the loudest state. |
| **Open · planning risk** | A card here is still Committed and the external item is not done. It is a risk to the plan, not a live stop. |

A dependency is resolved when the external item reaches Done (satisfied) or the card here reaches
Done (closed). Either way it leaves the workflow, its boundary card and its connector; the link and
its state remain in the card's **Relationships** drawer. The dependency count on a card counts open
links only and drops as each link resolves, disappearing when none remain.

## Related

- [Board types](board-types.md) — team, program and portfolio boards, and what each is for.
- [Warnings and signals](warnings.md) — every badge and warning, and what it means.
- [Using the application](using.md) — the board, a card, an initiative and the views.
