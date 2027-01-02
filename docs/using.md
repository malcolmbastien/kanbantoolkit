# Using Kanban Toolkit

This page covers the application from the outside: the workspace, a board, a card, an initiative. [Installing it](install.md) is the other half.

## The workspace

**Workspace Home** is `/app`: it does not add a board id or a `view=boards` parameter to the
address. Choosing anywhere on a board card opens that board, except its own favourite and kebab
controls, which act on the card without opening it; an outside press or Escape closes the kebab
menu. Board views carry the board they belong to; Today, Files and Workspace settings are
workspace-level addresses without a board. Old links that spell out `?view=boards` normalise back
to `/app` (keeping any home category, label or band choice).

The **Kanban Toolkit** button at the top left — the column mark beside its name, the same mark the
browser tab and public site use — returns to **Workspace Home**: a dense, coloured board library
with a left rail for **All boards**, **Today**, **Files**, **Templates**, **Categories** and
**Labels**. Categories are org-structure groups (Engineering, Product, Design and so on), with
built-in **General** first and always present for boards without another category; General cannot
be renamed or deleted, and deleting another category moves its boards to General. Labels carry
cross-team context. A board can have one category and many labels. Choosing a category or a label
is a selection, not an additive filter: it replaces the **Workspace Home** title with its own
name, shows the live boards in that selection, and choosing another category or label replaces
it; choosing the selected one again returns to Workspace Home. A category also shows the
**Archived** button at the right of the **All / Team / Program / Portfolio** filter row in the
larger body text size, counting that category's archived boards. Pressing it opens the archived
boards in that category and band, where a board can be opened read-only or unarchived back to the
live list; while those boards are open the button becomes **Back to <category>** and returns to
the category's live list. All boards and labels show only live boards and no Archived button.
The sidebar categories carry no archived icons, and its wider rail keeps ordinary category and
label names readable. Archived boards and everything inside them are read-only until unarchived. A title icon shows the
kind of page — a grid for Workspace Home, a calendar for Today, a paperclip for Files, a building
for a category, an archive box for the archived-board view, and a tag with the label's colour for
a label. The page title is the largest text on the workspace screen, using the display type size.
Categories and labels show their board counts beside them. The rail creates categories and labels
with its plus controls; editing and deleting happen in the selected category or label view itself,
behind the quiet vertical-ellipsis options button beside the title — **Rename** and **Delete** for a
non-General category, **Edit** and **Delete** for a label — so the rail rows and title stay
uncluttered and General stays protected. **New board** makes one. **Import board…** brings a Trello export, a Jira CSV or a plain
CSV in as one new board, with a mapping and preview step for lists, people and types —
[Importing a board](import.md) explains the files and what is created.

The same left rail stays on **Today**, **Files** and **Workspace settings** (`view=today`,
`view=files` and `view=admin`), with the current place marked; **Workspace settings** stays pinned
as a footer while the rail's navigation, Categories and Labels scroll above it. Choosing a
category or label from another workspace view opens Workspace Home with that filter. Today and Files warm in the background
and show a matching rail-and-page placeholder while their code is still arriving, so the workspace
chrome does not blank out on first visit. None of these is a top bar button or a phone **More**
entry; **Workspace settings** stays in the rail, while the command palette also reaches
**Workspace Home**, **Today**, **Files**, every **Category** and every **Label**. **Today**
is the daily reading of the current person's assigned and watched work. **My work** uses the board Dashboard's
**Needs attention** pattern with only the four signals Today needs: **High Priority**, **Due this
week**, **Overdue** and **Blocked** as count tiles over an **Items to review** table (item,
priority, column, due, signals and Open), led by an **Open issues** tile for every open assigned
issue. **High Priority** counts both urgent and high priority open work and wears a soft warm
accent, distinct from the neutral Open issues tile and the red Overdue and Blocked warnings. The table has no
**Start** column and lists all open assigned work, ordered by planned start with undated work last.
Choosing a row or its title opens the item's side drawer on Today; the row's **Open** control goes
to its board. Choosing a signal tile narrows the table and shows **Clear filter**; choosing it
again, pressing **Clear filter**, or choosing **Open issues** restores the full open-work list. A
plain **Watched cards** table (with no **Start** column) lets you see and manage the watch list
with **Stop watching**;
**Watched updates** is an activity feed for currently watched items; and up to six of the boards
opened most recently in this browser lead the view at the top, above **My work**, for quick access
— with no header count and no “more recent” row. It does not list workspace-wide deadlines or boards
needing attention, and Watched updates carries no inbox unread controls. Under **My work** on a
signed-out demo, pick whose work to show; on a signed-in instance it is the account's person.
**Today**'s pulse reads as five tinted count cells above the review table, recent boards wear the
same separate kind badges as Workspace Home, and Watched cards sits beside Watched updates. The
sidebar Today entry carries the current person's open-issues count and a second red count for
overdue or blocked issues.
**Files** sits in the same shell and lists every attachment uploaded to a card in the workspace,
newest first, with search by file, card or board and a count in the header and footer. It is
read-only: a file opens through the same signed download address, its card and board buttons go to
the work, and **Copy link** copies the absolute attachment link. Uploading and deleting files stays
on the card's **Files** section, and the view explains when the instance has no file storage.

<img src="img/guide/today-view.webp" alt="The Today view: Recent boards above My work with the Open issues, High Priority, Due this week, Overdue and Blocked tiles, the review table, watched cards and watched updates" width="1100">

*Today reads the current person’s week in one place: what is planned, what is late or blocked, and the cards they watch.*

<img src="img/guide/files-view.webp" alt="The workspace Files view: a search field and a file row for launch-notes.pdf showing its type, card and board with Open card, Copy link and board controls" width="1000">

*Files is a read-only index of attachments across the workspace; opening a file goes through its signed download address.*

Each board card on **Workspace Home** is compact and dense: a clear kind badge with icon and
**Team**, **Program** or **Portfolio** words sits separate from the board title, the description
has a fixed reserved area whether one is written or not, and the reading strip always shows the
same factual fields. A work board shows **Open**, **Blocked**, **Waiting** and **Discovery**
(including zeroes; discovery options never enter the delivery counts), while a **portfolio** card
shows **Objectives**, **On track**, **Watch** and **At risk** for the period it opens on;
coverage gaps stay on the portfolio board itself. Cards carry only a favourite star and kebab; the
footer names the category and labels. Board kinds keep one colour and icon everywhere: Team is
emerald with Users, Program sky with Network and Portfolio violet with Layers. **Favorites**
render as cards in a 2-column grid, while **All boards** is a 3-column card grid; there is no
separate List view. Reading-cell labels wrap rather than clip, and all four cells share the row
equally. The selected category or label and the
board-type choice are saved in the address so reload and back restore them. **Templates** open with the page title **Templates** rather than a leftover category; their
compact blueprint cards are a blue graph-paper sheet with an inset plate line, a
**Template** label, flow/lane counts, a quiet **Open design** action and no repeated primary
button or sidebar count. Favourites and **Recent boards** (which live on **Today**) are this browser's —
they survive a reload and follow no one to another device.

On a browser-only build, the browser holds the whole workspace and nothing is sent anywhere. On an
instance, the boards are shared, and signing in adds your account to the workspace's people.

The **command palette** (<kbd>Ctrl</kbd>+<kbd>K</kbd>, or <kbd>⌘</kbd>+<kbd>K</kbd>) reaches every
board, card and view, and the verbs that make them. From anywhere it also opens **Workspace Home**,
**Today**, **Files**, and any **Category** or **Label** (as that single selection), while a board is
open it lists that board's views — **Discovery** and **Delivery** flows included. Each verb is the
same call the drawer or the card menu makes, so the board's own rules decide — a full `block`
column refuses the move with the same sentence, and a verb that would be refused is not offered.
The search field beside it searches every board by title, description and comment, and shows the
line that matched.

The built-in **Manual** opens from the book button in the top bar, the phone **More** menu, a signed-in
account menu or the command palette. It is a focused modal over the dimmed screen: a searchable
index on the left lists every important feature, view and element, and the right column shows that
page's instructions, notes and screenshot. Links inside pages interlink like a wiki, and the
keyboard shortcuts page points to the shortcut sheet. The manual and its images
load only when opened.

The app is drawn **light or dark**. It follows your device until you say otherwise: the appearance
button in the top bar, to the right of **Keyboard shortcuts**, steps through **System**, **Light** and
**Dark**, its icon shows the answer in force, and the command palette takes each by name
("Appearance: Dark"). On a narrow window the same choice is in **More**. The choice is this browser's — it survives a reload, and it is not part of
the workspace, so an export does not carry it and resetting the demo does not change it.

<img src="img/guide/board-dark.webp" alt="The Team Atlas board in the dark appearance: light text on dark surfaces, with the same column colours, cards and top bar controls" width="1100">

*The dark appearance keeps each colour’s role and shortens the light; the board reads the same.*

The top-bar field is a **jump**. **Search** in the board's view switcher is the **reading**: the same
words, but scoped to this board's live work. A row opens the card and leaves the results behind it. On
a portfolio board Search reads the objectives, key results and periods it manages instead, with
Period and Health filters; choosing an objective focuses it on the board. The
query is in the URL, so back and a shared link restore it. Navigating between a board's views clears
active card filters and the Search query so each section opens fresh, and switching boards clears
them too; the top-bar finder's **Search this board** action still opens Search with its words and no
card filters. [Reading a board](reading-a-board.md#search-a-jump-and-a-reading)
explains both.

## A board

Every board is a **team**, **program** or **portfolio** board; [Board types](board-types.md) explains
what each level is for and when to choose it. The level is fixed when the board is made: **Board settings**
shows it but does not offer to change it.

A Team or Program board has two board views in its top bar (and phone view bar): **Discovery** and
**Delivery**. In the wide top bar they sit together inside one segmented toggle ahead of the
secondary views, so the pair reads as the board's two related working surfaces. Discovery wears a
lightbulb and Delivery a rocket. Discovery holds the board's own Ideas / Explore / Ready to commit
work, and Delivery is the existing board with its Initiatives and Cards flows. A Portfolio has no
discovery flow and offers neither Discovery nor Delivery.

**Board settings** is a tabbed dialog whose width and height stay put as you switch tabs, so the
window never jumps; a long tab scrolls inside it. **General** holds the board’s name and
description, the template a board design can be saved as, and — on a **team** board — its WIP
enforcement; a **program** board makes no cards flow of its own, so its General tab omits WIP
enforcement and each linked cards workflow follows its owning board’s policy; **Cards** its
card types and the type new cards default to; **Initiatives** this board’s own initiative
categories; **Tags** its tags; **Boards** the workflows a program reads beneath it; **Access**, shown to an
account Admin or that board’s Administrator, chooses workspace-visible or private visibility and
each person’s board role (No Access, Reader, User, Manager or Administrator); and **Export**,
its own rarely used tab on a team board, writes the board’s cards as a CSV table. A type, category or tag takes its colour from a named
set of eighteen presets — Sky, Violet, Rose, Amber, Emerald, Slate, Indigo, Teal, Pink, Lime, Orange,
Cyan, Red, Yellow, Green, Blue, Purple and Fuchsia — rather than a colour wheel; a workflow header
offers the same swatches in **Edit layout**. Creating a type, category or tag waits behind its
**New card type**, **New initiative category** or **New tag** button, so the tabs open on the lists
themselves. A card type edits its colour and icon together in one
popover opened from its mark in the **Cards** tab (an existing type's edit row and **New card
type**): the panel offers the colour presets and **Default icon** plus every curated glyph.
Choosing updates the mark at once and keeps the popup open; wheel or scrollbar movement inside it
also keeps it open. The popup is sized to show its full content without a scrollbar at desktop
heights (it scrolls internally only in a short window); **Done**, Escape or an outside click
closes it.
Without a custom icon it wears the default **Card** glyph (a check in a square) in its colour, and
choosing **Default icon** returns it to that default. The icon stands beside the type's name on
every card that carries the type. An initiative category uses the same combined colour-and-icon
control on the **Initiatives** tab (rows and **New initiative category**) and in a template's
category and new-type forms: it stands in the category band on initiatives that wear it, and
without a custom choice wears the default **Launch** rocket glyph in the category's colour. A tag
edits its colour and optional icon together on the **Tags** tab, standing beside the tag's name on
the card, in the drawer and in the tag picker. Wherever a card type or initiative category is listed
or chosen it draws its chosen or default icon in the entry’s colour, never a colour dot; a tag
draws its chosen icon in colour or its colour dot when none is chosen, never both. A tag is
edited like a card type — its pencil
swaps in one row for colour, icon and name, committed together on **Save** — and deleting a tag
cards still wear warns that it will be removed from all of them, then does exactly that.
Only the tabs a board can act on are shown, and changes are saved as
you edit.

<img src="img/guide/board-settings.webp" alt="Board settings on its Cards tab: the stable-size dialog with tabs for General, Cards, Initiatives, Tags and Export, card types with their colours and icons, and the New card type control" width="1000">

*Board settings keeps one window size across tabs; card types, initiative categories and tags live on their own lists.*

The **Detail** control in the board’s secondary bar chooses how much of a card the board draws —
**Mini**, **Compact**, **Summary** or **Full**. Compact is
one line per card (title, tinted colour accent with the type icon, due day and first person), for reading a long column at a
glance; Mini is a colour tile whose single top-right dot is orange-amber for a warning and red when
blocked, and an initiative wears a stacked Target tile there. On a wide window a Mini column is only as wide as its header needs, keeping the column name
whole and wrapping its tiles, and the flow scrolls sideways if the columns together outgrow the
window. Hover or focus a Mini tile or a Compact row to read the card it stands for. It is one person's reading,
remembered in this browser per board. It changes only the drawing. **Edit layout** always shows
Full and disables the dial. The same **View** section in the Card filters drawer offers **Card
detail**, **Sort cards** (Manual order, Priority, Due date, Recently updated, Newest created or
Title), **Group cards** (No grouping, Priority or Card type) and **Density** (Comfortable or
Compact). Sorting and grouping change only how cards are drawn inside each lane: grouped lanes show
a labelled section with a count, and Priority, Due date, Recently updated, Newest created and Title
order cards inside it while ties keep lane order. Compact tightens card padding, gaps, headers and
cell floors without changing any field, placement, rollup, WIP or warning. These choices are
remembered per board in this browser.

**Filters** opens the board’s **Card filters** drawer: quick filters, **View** reading choices,
saved views, then text, type, initiative, assignee, priority, tag, date created, last updated,
time in lane, blocked, overdue, due-soon, late start and unowned. The **Filters** control opens the
drawer and carries no count badge. The **Quick filters** row has one-click chips for **My items**
(the current person in the assignee filter), **Urgent**, **Blocked**, **Due soon** and
**Unassigned**; each chip toggles its own facet and leaves every other active filter alone, and
**My items** stays disabled with an explanation when no current person is known. With no filter
active the drawer shows no card-count summary. When a filter is active, a pinned active-filter bar
in the drawer header names the matching saved view (or reads **Filters active**), states how many
cards match (and how many are dimmed in Dim mode), and offers **Clear filters**; it stays visible
while the drawer body scrolls. Saved views are applied from their row in the drawer or the **Saved
views** menu in the board Search view; the row matching the active filters and the reading choices
it carries is highlighted with a check and an **Active** label. Both surfaces list the same board
and shared saved views; **Save current view** reveals the name field, with Save and Cancel, rather
than showing the name field all the time. A saved view keeps the current text filter, property
filters, card detail, sort, grouping, density and filter mode: the **Text** field in the drawer and
the Search query in Search, so applying a saved view from Search restores its query (or clears the
query when it has none) and applying it in the drawer restores the Text field and reading choices.
Each saved row has an update control that replaces the stored view with the current one — including
the Search query when updated from Search — while keeping its name, id and board scope. Each saved
row shows how many cards the saved view’s filters match in the drawer, and how many live items its
stored text and filters match in Search, independent of the live filters, query, reading choices
and stage; it reads 0 when nothing matches. **Copy link to saved view** sits beside each row, and
**Copy link to this view** copies the live view; the link carries a self-contained snapshot of the
filters, text and reading choices so another browser opens the same view without having the saved
entry, and the token is consumed from the address after opening. Deleting uses the same
confirmation in both surfaces. **Clear filters** in the active-filter bar turns the filter off
without deleting the saved view. Deleting a saved view is a separate trash action behind
confirmation: deleting the active saved view clears the active filters it stood for, while
deleting any other saved view leaves them alone. In Search, the saved views row sits above the
query field, and the query, its summary and hint sit in the same filter block as the quick
filters and search properties; the query counts as an active filter: **Clear filters** sits at the
top and clears the query, property filters and stage without deleting saved entries. Results are
always ordered by relevance with no sort preference, and a stable scrollbar gutter keeps the
filter card and table from shifting when results scroll. Every filter dropdown shows how many
matching items each choice holds under the current query, stage and other filters, ignoring that
field's own filter, right-aligned in one column with a reserved check slot so selection never
moves a count; Sub-task items and the Sub-task Type choice are left out of Search. The filters
narrow the cards workflow only; the initiatives and external-dependency workflows stay whole as
context and say **Not filtered** in their headers while a filter is active. Every choice the board
defines stays selectable even when no current card matches it — card types, initiatives,
priorities, tags, statuses, date created, last updated and time-in-lane thresholds, and workspace
people through a search picker of removable chips with Unassigned alongside — so a saved view can
be made for work that has not arrived yet. **Date created** filters by age since the card was
made: Any time, 7+ days old, 14+ days old or 30+ days old. **Last updated** filters by days since
the card last changed — an edit, move, note, checklist or criterion change, block or filing — with
the same choices. **Time in lane** filters by days since the card entered its current lane, and
the Search view names that field **Time in lane** instead of Age. **Filter mode** chooses what
happens to the cards outside the filter. **Dim** is the default: they stay in their lanes and
recede visually as context only — they cannot be opened, dragged, selected, focused, right-clicked
or ticked until the filter is cleared or they match; counts and WIP continue to describe the whole
lane. **Hide** narrows the board to the matches. The mode is view state and resets on a reload
unless stored in a saved view or shared link; it is not written into the workspace or the URL.

While a filter is active, a floating **Filters active** notice sits over the board, showing
**Showing X of Y cards** (plus how many are dimmed in Dim mode), and a
**Clear filters** control. It floats centered at the top of the board and appears only while the
filter drawer is closed — with the drawer open, its active-filter bar already does that job. The
secondary bar adds no Clear filters button, so the board's controls keep their positions when a
filter becomes active. Opening **Filters** over an open card replaces the card drawer with the
filter drawer; the press does not dismiss the card and move the control first.

**Activity** in the same bar opens the board's own stream in that drawer: cards made, changed and
deleted, and changes to the board's design and workflows, with who and when. An agent's changes are
recorded here too, with the token name and a small provider mark beside the person's photo. It is
not a second card record — a card still on the board links into its drawer, and a deleted card is
never named. [Reading a board](reading-a-board.md#board-activity) has the reading in full. On a
wide board, clicking the board's empty ground dismisses whichever side drawer is open — a card,
Card filters or Board activity.

The same secondary bar has a **Connections** toggle, except on a portfolio board (whose focus is
how initiatives roll up to objectives and which draws no connections between them). It is a
reading aid: off whenever a board is loaded, and it does not change the work or intercept a click. Its strings follow the cards when a flow scrolls sideways and always stay drawn, even when
an endpoint scrolls outside the flow's visible area. On a program board the strings run between
every card the surface renders, including cards from linked workflows, so cross-board connections
show without leaving the program. A card's drawer adds a **Connections** button
that narrows the same lens to that item's own strings on its own board until the drawer closes or
the board changes; a card with no hierarchy or dependency connections keeps the button disabled,
and a card that lives on another board keeps it disabled until **Open on** takes the reader there.
An initiative card's hierarchy and connections badge scopes the same lens to that
initiative without opening the side drawer, so its hierarchy stays in view; pressing it again
clears the scope.

Every Team and Program board owns one **Discovery** flow with three fixed stages — **Ideas**,
**Explore** and **Ready to commit** — and its delivery flows use three fixed stages: **Committed**,
**In Progress** and **Done**. The stage belongs to the column, so a card's status is never a word
somebody chose; the shape inside a stage is the team's. Discovery options are not delivery work:
they stay out of delivery rollup, status, Timeline, Planning, Flow and the Dashboard’s Initiatives
and Needs attention readings, while the Work map shows only the people assigned to live options
together as one **Discovery** group, never the options individually; a team dashboard’s **Time in column** shows the
Discovery flow’s own option counts and ages beside the cards flows. An
option crosses into delivery only from Ready to commit — through **Commit to** in the card menu or
**Commit…** in the drawer — into one of the board's own delivery flows. Options reuse the workspace
card types (or None); committing to the
Initiatives flow applies the reserved Initiative type and records the old type in history. **Edit layout** splits a column into cells, renames them, adds a lane, or removes
one. Every editable lane header carries two controls, **Layout options** then **Column
properties**: Layout options opens its structural actions — split this cell into columns or rows,
add a column or row to a split, flip columns ↔ rows, move, insert a sibling after, duplicate, and
**Remove lane** in the danger treatment — while Column properties opens its name, WIP limit and
Kind side by side (the kind choices are simply **Active** and **Queue**), policy and exit criteria. Typed top-level columns stay fixed in place, so their layout menu offers
only split, add and flip. The amber **edit mode** badge sits in the middle of the secondary bar. **Save** stays disabled until the design actually differs from the board it was drafted from —
changing a name back disables it again — so **Cancel** is the only way out of an untouched edit. A lane is removed only while it is **empty**: deleting a column never moves a card, and a split
whose remaining cell holds cards is left as it is rather than folded over them. Removing an empty
lane or cell in **Edit layout** happens immediately, without a confirmation dialog. **Column
properties** marks a lane **Queue** (work waits there) or **Active** (work is done there);
**Committed** defaults to Queue and **In Progress** and **Done** to Active, and a marked lane
passes its mark to its sub-lanes. Flow efficiency counts Active time since commitment, so marking
the waiting columns is what makes that figure mean something. Discovery lanes carry no Queue/Active
mark. Any column folds to
a narrow vertical rail, including the subcolumns of a split — Dev and Test under In Progress can be
folded independently; a row sub-lane of a rows split folds to the same inset rounded strip laid
horizontally, with all four accent borders and its count at the right of its name. Expanding either
gives its cards back.

When a workflow is wider than the window, a soft edge fade scrim and a round chevron signal
vertically centered on the row point to the side with more columns; the hint follows each row on
its own and clears at the end. On a handheld screen the column strip in the workflow header names
every column instead.

<img src="img/guide/board-overview.webp" alt="The Team Atlas demo board: the discovery flow, initiatives flow and Cards flow with Ideas, Explore, Ready to commit and Committed, In Progress, Done columns" width="1100">

*The Team Atlas demo board. Discovery sits beside the delivery flows; delivery uses Committed,
In Progress and Done, and the cards' progress rolls into the initiatives above them.*

A **portfolio** board has no **Edit layout** in the lane sense and links no workflows: its Board
settings show only **General**, and its surface is based only on the initiatives mapped to its
objectives. Each objective belongs to one period, and the board reads one period's objective set
at a time: changing the period picker changes the objectives shown in the **Objectives** rail and
focused detail. Below the period summary, the board uses a master–detail inspector: a uniform
**Objectives** rail on the left keeps every objective the same compact height: title and health
pill at the top, a full-width segmented progress bar through done, in progress and committed,
and `38% · 12/32 done` opposite an **N Initiatives** count pill. The focused detail panel
on the right leads with the objective's static information as cards: **Description** with a
**Show more** toggle for long text and **Key results** with a tile per statement (the trailing
target such as `85%` reads as a badge). When both are
present they sit side by side; description alone or key results alone takes the full width, with
key results tiling horizontally; neither draws no static card. Then comes one row per mapped
initiative with its own stage badge, board origin, progress, derived status
(a count of warnings, on schedule, scheduled, unassigned or completed) and assignee.
On a wide window those columns line up across every initiative row; on a narrow window the facts
wrap inside each row. Stage badges stay on one line, and a quiet on-track initiative reads **On
schedule** without a zero count or an expand chevron.
Only an initiative with warnings expands: **Initiative warnings** shows warnings on the initiative
itself, **Work below with warnings** shows the specific connected cards in compact, larger-type rows
(warning labels, issue title link and any board-origin column aligned on a wide panel and wrapping
whole when narrow; a shared issue board is named once in the section heading when it differs from
the mapped initiative's board, omitted when the same, and rows carry a board-origin column only
when issues span several boards; each issue title is the link to its origin board, with no
separate **Open in board** button), and **General warnings** shows subtree findings that name no
single issue. Empty sections disappear, and a quiet initiative simply shows its quiet status with no rollup
or filler message. The row's warning count matches all warning findings shown when it is expanded.
The portfolio board keeps its focus and opens no card side drawer: choosing a mapped
initiative's board origin, or the title of one of its warning issues, opens that item on its own
board — the board loads with the item's drawer already open. Choosing a rail item focuses
the detail. On narrow windows the rail sits above the detail.

Its shape comes from its objectives: **Edit objectives** edits in place in the main board UI rather
than opening another screen. The period summary and its picker remain above, **Save** and
**Cancel** replace **Edit objectives** in the secondary bar, and an **Add objective** field appears
for the selected period. The **Objectives** rail still chooses which objective is open; the
focused panel becomes plain fields for that objective's name, description and key results, with
a clear top-right control group for moving up or down and a rose **Delete** button, plus a
per-objective period-options menu for moving or copying to another period. It is a draft: Cancel or Escape discards the changes and returns to reading, Save
commits them, and nothing is stored until Save. Fields stay to compact widths; reading dashboards,
mapped initiatives and initiative flows are hidden while editing. Periods are
managed in their own window opened from the secondary bar beside **Edit objectives** while
reading, while the period summary keeps a wide picker to switch the displayed period and objective
set; its trigger and options show the period name above its dates. **Map an initiative** remains a
read-mode action only. Read mode stays the map of objectives and the initiatives that serve them;
its navigation is **Board** alone, because the dashboard, timeline and archive report on work a
portfolio does not hold itself.

The top bar is **one line at every window width**, so the board never loses height to its own
navigation. It carries the board switcher, the **Discovery** / **Delivery** segmented toggle, a
**Views** menu for the board's other views, the inbox and search, and the appearance and account
controls. The **Views** menu groups Dashboard, Timeline, Planning and Flow under **Analyze** and
Work map, Archive and Search under **Explore**; each choice keeps its view's own colour on its icon
and the active choice wears that colour's tint. Its trigger names the active view, and a single
secondary view such as a portfolio's Search stays a direct button. **Keyboard shortcuts** and
appearance step into a **More actions** menu on a narrow window. It measures its own row: labels
stay visible while the row has room for them, and when the row is tight they fall back to icons
with the same words in their tooltips and accessible names.

The board's own actions live just below, in its **secondary bar**: **New card** (with its workflow
chooser when the board has more than one cards flow), **New initiative** and the **Board** menu
holding **Edit layout** and **Board settings** sit beside **Detail**, **Connections**, **Activity**
and **Filters** (a portfolio board omits **Connections**). In **Edit layout**, **Save** and
**Cancel** replace the **Board** menu there. The create buttons keep their words instead of
shrinking to icons and lead with a prominent plus icon as the add cue, with **Card** and
**Initiative** naming what is added. Every action shares the same height as **Activity**,
**Connections** and **Filters**. The bar never wraps, even when a side drawer takes part of the
width: the **Detail** dial steps down to its named button, and the reading and design controls
fall back to their icons while keeping their tooltips and accessible names. On a wide window that
**Detail** button opens a small anchored menu of the four levels; on a phone it opens the detail
sheet.

A board carries **flows**. A Team or Program board has one **discovery** flow and its delivery
flows: exactly one **initiatives** flow and one or more **cards flows** (a Program board has only
the initiatives delivery flow). Two columns named Committed can mean different things on different
flows, so each band names its flow, and a card belongs to exactly one of them.

In **Edit layout** a cards flow can be added (**Add a cards flow**), copied, renamed, moved up or
down, and removed — but only while it is empty and another cards flow remains, so a board never
drops to none and work is never thrown away with a column set. On a **team** board the initiatives
flow can be renamed in its header too; its three typed delivery sections and their order stay fixed. **Copy** keeps the flow's columns and
description under a name ending in “Copy”; its cards stay where they are. A program board aggregates other
boards and has no cards flow of its own: its own **Initiatives workflow** is the primary band, in a
sky-tinted shell with a larger heading, while linked workflows (initiatives or cards) sit beneath
a quiet **Linked workflows** heading in a slate inset group with compact, non-sticky headers and
the lighter cards-flow column colours. A portfolio links no workflows and reads the initiatives
mapped to its objectives. While **Edit layout** is open the board switcher is disabled; the
workspace-home link asks before leaving, because leaving would discard the unsaved design.

Folding is a view
choice, not an edit.

Each workflow can carry an optional line under its name — what it is for — and its own colour and
icon. In **Edit layout** an editable workflow's mark and name are one control, outlined with a
persistent dashed indigo border, soft tint and pencil cue that deepen on hover or focus. Press it to
open one combined popup with a **Name** field, the colour presets and the icon choices — there is
no separate rename button or second icon control beside the title. Colours and icons update the
mark at once and keep the popup open; Name commits on Enter or blur; Escape or a press outside
closes the popup. Its **Done** button also closes it and returns focus to the control. Wheel or
scrollbar movement inside the popup keeps it open, and at a normal desktop height the whole
Name/Colour/Icon panel fits without a scrollbar. The line under the name is edited in place beside the control. Where a workflow's
name is fixed (a program board's standard headings and linked bands), only its mark is the
appearance trigger for colour and icon. Leave the line empty and the workflow shows only its name
and count. Without a custom icon a cards flow wears the default **Card** check-square glyph and an
initiatives flow the default **Launch** rocket glyph, both in the workflow's colour; choosing an
icon replaces it, and **Default icon** returns to it.

The drawer, card pips, initiative rollups and external dependencies are explained in [Reading a board](reading-a-board.md).

A card is made in a **Committed** column's footer (**Add card to …**) or from **Card** in the
toolbar. When the board has more than one cards workflow, the arrow beside **Card** names the flow
the card belongs to; choosing a flow also makes the card there. An initiative is made in the
initiatives workflow's Committed footer (**Initiative**) or from **Initiative** in the toolbar.
A discovery option is made with **Option** in the Discovery view (or **New** on a phone),
in Ideas, as type None unless another card type is chosen. These create buttons act on click
only and keep an open side drawer in place, whether they sit in a column footer, the secondary
bar or the Discovery bar. A newly created card, initiative or option opens in the drawer with
its **Title** field focused and its placeholder selected, so typing immediately names it. A card that turns out to be an outcome can be converted from its card
menu (**Convert to initiative**):
the same item is kept — its id, people, tags, links, comments, dependencies, parent and history —
and it takes the Initiative type, with the old type recorded in its history. Its placement leaves
the cards flow for the initiatives section of the same stage; its category is left for you to choose.
It is one card at a time, and offered only where the board has an initiatives cell. Drag a card to
another cell to move it — including into another cards flow, where the target flow's WIP limit
applies. A column can carry a **WIP limit**; on a team board, **Board settings** decides what a limit does — show a soft amber
**At limit** line and count when full, and mark a breach with hazard tape (**visualize**),
hold the move until a reason is given (**justify**), or refuse it (**block**) — and that policy covers
every cards flow on the board. A program board offers no WIP enforcement of its own: its linked cards bands follow the board that owns each workflow. An initiatives **section** can carry a WIP limit too, but it only
warns: its **N/limit** counts the initiatives whose rollup put them there, and no move is held by it.

A cell can also list **exit criteria** — the steps an item must complete before it moves forward. In
**Edit layout**, open the cell's **Column properties** and add, rename or remove criteria. The cell's info icon
is tinted with its column stage's offset ink and shows its own policy and, below it, a new **Exit criteria** section listing its own criteria. A
subcolumn that only inherits a parent's criteria gets no info icon of its own and does not repeat
the parent's list in its tooltip. A card in that cell shows all applicable criteria under **Exit
criteria** in its drawer; tick each one as it is done. A parent lane's criteria are inherited by
every cell beneath it, listed after the cell's own on the card. When nested criteria
come from more than one column, the Full card checklist and the drawer rows tag each criterion with
the column applying it — **via Dev** — with the full “Applied by Dev” wording on hover; a single
cell’s own list repeats no column name. An inherited criterion gates leaving the lane that owns
it: moving between subcolumns inside that lane stays inside its area and is allowed, while a
subcolumn's own criteria still gate leaving that subcolumn. A card cannot move forward out of the cell (to a later stage) while any criterion that
applies is unticked: a forward move is refused with a message naming the cell and how many
criteria remain, like a blocked WIP move, and a reason for a full destination does not waive it.
Moving the card backwards to an earlier stage is allowed.
While a card (or a selection containing one) is dragged forward out of such a cell, the would-be gap
turns red, a hint in front of the dragged card reads **Exit criteria open** with the cell and
remaining count, and the target lane shows a no-drop cursor; releasing still raises the warning. At Full a card in that cell shows the checklist below its footer; press a row there to tick it
without opening the card, or <kbd>Shift</kbd>-click a row to select the card for a bulk action
without ticking it. Summary shows an exit-criteria chip with the ticked/total counts — amber while
any remain and emerald once all are done. Compact and Mini carry no exit-criteria marker, though
their hover and focus reading and accessible name still give the counts. Moving the
card within its cell, between subcolumns inside the lane that owns the criterion, backwards to an
earlier stage, or into a cell that lists criteria, still works, and a tick stays on the card when
it leaves. A refused forward move raises a visible notice above
the board's foot naming the card, the
cell and the unticked criteria; it dismisses itself after a short timer, or sooner when Dismiss is
pressed, a criterion is ticked or the card is opened. Ticking or unticking a criterion adds an
entry to the card's **Flow & History** naming the criterion, with who and when. Templates carry no
exit criteria.

<img src="img/guide/exit-criteria.webp" alt="A Full card in Committed with its Exit criteria section below the footer, showing 0/1 and a tickable Ready for review row" width="680">

*At Full detail the cell’s exit criteria sit below the card footer; a row ticks in place and the counts turn emerald when complete.*

<kbd>Shift</kbd>-click cards to select several; the wide card menu does not repeat **Select**.
Dragging any card in the selection moves the whole
group to the cell it is dropped in, with the grabbed card at the drop point and the rest following
it; the selection stays active. A group move goes through the same WIP policy as one card, and a
group the lane cannot take is refused whole rather than half-moved. The bulk bar groups its actions into **Move** (lane and board), **Triage** (type, priority, tags
and target dates), **Organize** (roll up to and assign) and **File** (cancel/discard/archive and delete),
with the selection count and **Clear selection** above them. The **Triage** controls set or clear **Priority**, add one of the board’s **Tags** (or clear them
all), set the promised **Due** date and set or clear the **Target dates** window. A date is a real
calendar day between 1900 and 2100, and **Target start** must be on or before **Target end**; a reversed, malformed or out-of-range date
is refused with an inline message and changes no card in the selection. The controls carry the same icons and colours as the cards — type
colour/icon, priority chevron and tone badge, tag colour/icon and calendar-tinted dates — and their
menus open above the bar and close on Escape without clearing the selection. These are field edits
on the selected items only and change no status, rollup, WIP or dependency.

The keyboard reaches everything. Focus a card and press
<kbd>Shift</kbd>+<kbd>F10</kbd> for its menu — **Move to lane**, **Move earlier**, **Move later**,
**Set parent…** — and <kbd>Enter</kbd> to choose. <kbd>Escape</kbd> closes a panel and gives the focus
back. Press <kbd>?</kbd> anywhere you are not typing — or choose **Keyboard shortcuts** in the command
palette — for the full sheet, grouped by where each key works.

<img src="img/guide/keyboard-sheet.webp" alt="The Keyboard shortcuts sheet, grouped into Everywhere, Board, Card drawer, Search and palette, and Dialogs" width="720">

*The shortcut sheet: every key path, grouped by where it works.*

## A card

On Full and Summary a card's type sits in a `3px` coloured cap over a soft-tinted header strip,
with its icon and uppercase name on the left and its status and priority marks on the right, so a
long type name is never clipped. Every card face insets its header, priority marks, title and
details 6px from its left and right edges. A **Blocked** card gives up its type colours and takes
the blocked rose treatment across the whole face: the cap is solid rose, the header strip is
rose-100 with its icon and label ink in rose-800, and the card surface, body, footer and
exit-criteria and links sections are rose-50 with rose hairlines and a rose-300 outer border. The
type's icon glyph and name stay, the **Blocked** pill stays solid rose, and **Waiting on N** sits on
the parent row in the body. A type None card draws no cap or strip. At Full, below the footer and
exit-criteria checklist, a **Links (N)** section lists open dependencies in both directions:
**Depends on** (*must finish first*, amber) and **Waiting on this** (*waiting on this card*,
indigo). Each row names the linked item, its stage pill, and a small rose **Blocked** badge when
the linked item is marked blocked (with a rose row edge). Hovering a row opens a rich preview of
the linked card with its priority, blocked reason, type or category, people, deadline, tags,
status, board and column instead of a native tooltip. Closed and satisfied links stay in the
drawer, and when none are open the section is not drawn. Pressing a row opens that item in the
side drawer on the current board without opening the card carrying it;
an item on another board keeps the standard off-board notice and **Open on board** action.
**Waiting on N** remains the live open-wait count. The **Dependencies from other boards** workflow below the cards shows external
dependencies as compact summary rows in their stage columns rather than full card chrome, at every
board detail level.
Priority is a bold chevron mark in the top-right corner: double up for **Urgent**,
one up for **High**, a dash for **Medium**, one down for **Low**, in stronger tones at each step.
The Mini tile draws no priority mark; hovering or focusing it shows the priority in the reading
layer.

Choose a card to open its panel. The drawer header keeps the card's type beside the controls
(watch, **Connections**, **More** and Close); no board chip or Open on board button sits beside it,
and the type label stays whole rather than clipping in the narrow row. When the card is not on the
page in front of you, a short notice under the title says which board it is on and how it reached
this view — through a linked workflow on a program board, as an external dependency, from a board
that does not show it, or away from a board. A card on another board is **read-only** here until
**Open on** takes you to its own board: fields, edits, comments and its **Connections** button stay
closed, so its tags and type are never edited against the wrong board's vocabulary. The notice
wears a lock-marked **Read-only** badge beside the board name. A card opened
away from a board that still lives on the selected board stays editable. The **Open on** button
carries an external-link icon and is the one way there. The title
sits on the next row with **Mark blocked** beside it; a long title wraps onto as many lines as it
needs, and a card with no type simply starts with its title, with no empty band where the type
would be. **More** at the top of the drawer opens a small anchored menu for
**Duplicate**, **Cancel**/**Discard**/**Archive** and **Delete** — or **Restore** for filed work, and
with the reason stated when an action is unavailable — without moving the drawer's fields; Escape
closes it back to **More**. An unfinished delivery card offers **Cancel**, sending it to the board's
Archive recorded as **Cancelled** with any optional reason. A single discovery option offers only
**Discard** in its drawer and card menu (never **Cancel** or **Archive**); discarding sends it to the
board's Archive recorded as **Discarded** with any optional reason. Selecting several items in the
bulk bar also offers **Delete**, which permanently removes the selected cards or options after
confirmation. Discovery options carry no dependencies in either
direction and no parent; organize them with types and tags until they are committed to delivery.
Their card menu disables **Set parent…** and **Remove parent**, and the drawer omits **Parent** and
**Dependencies** controls. **Overview** opens with a compact **Details** summary — status and column,
priority, type for a card, parent, people and, when set, tags, target window, due date and external
link — with **Expand** / **Collapse** turning that summary into the editable version
of the same facts in the same order, plus any unset fields and the read-only creator, with nothing
repeated. When a due date is overdue, due today or due soon, the summary shows the date itself
beside the relative due chip:
status and column, then priority and type sharing one row, then **Parent**, then people, tags,
**Target start** and **Target end** side by side, the **Due** row beneath them (its label and
explanation on the left, the date and its due or overdue chip in the right column under **Target
end**; a phone stacks it), an external link to where the work lives elsewhere and the creator (on
an initiative, status spans the row and priority shares the next with its category). The description (a rich editor with a
formatting toolbar) follows directly below the Details card, then the sub-tasks, exit criteria and
files. A tag or person chip is removed by its own
X; pressing the chip's name leaves it in place. The creator is recorded and is not editable; it
appears only when Details is expanded, never in the collapsed summary.
**Target start** must be on or before **Target end**: only real calendar days between 1900 and 2100 are accepted, and a
reversed pair is refused with a message beneath the fields while the previous value stays; the card
menu and bulk bar apply the same rule. A due date before the plan is a warning, not an error:
**Due before target** names whether the promise falls before the planned start or finish.
Select words in the description and the toolbar formats them in place while the field still stores Markdown. Markdown shortcuts work as you
type too: `# ` starts a heading, `- ` or `1. ` a list, and `**bold**`, `*italic*` and `` `code` ``
are recognised as they close. Title and description save as you type; while either is focused a
**Done** button beside it finishes editing, as do Enter for the title and Ctrl/Cmd+Enter for the
description. Typing `@` in the description offers a teammate to tag, and `#`
opens the searchable card picker at once: with nothing typed it lists the active cards on the board
you are viewing, other than the card itself, and once you type it searches every matching active
card across the workspace; archived cards are never offered. Escape closes the picker without
closing the card, and `# ` at the start of a line still makes a heading. Each choice is an inline
chip that keeps the target’s stable id and follows its
current name or title after a rename. A card chip also wears a small card mark and a live badge for
the target’s current stage — Ideas, Explore, Ready to commit, Committed, In Progress or Done — updating as the card moves
(or as its work rolls up on an initiative); clicking a card chip opens that card, including from
another board, a deleted target keeps its saved label without a status badge, and a card archived
later stays readable as a chip. **Comments** is the conversation about the card, with the composer at
the bottom of that tab; **Relationships** leads with a **Rolls up to** table holding the connected objective and its
**Rolls up to** chain — the objective row and each ancestor row with its board link aligned at
the same right edge — then the work below, where each **Breaks down into** child row is a link to
that child and navigates to its own board when it lives elsewhere, **Everyone involved** on an initiative, dependencies and
**Card mentions** — the cards this description references and the cards whose descriptions
reference this one, with the matching sentence as context; **Flow & History** is the
card's record of changes — every move, edit, exit-criteria tick, block and link, with who and when.
Each entry shows the author's photo, and an agent's change also names its token with a small
provider mark beside it. At the top of
**Flow & History**, a **Flow** section reduces the card's own time to three numbers — open or lead, cycle, and the current
cell or delivery day.

<img src="img/guide/card-drawer.webp" alt="The card drawer for Rebuild the signup form: type, title, Overview, Comments, Relationships and Flow & History tabs, and the collapsed Details summary with status and column, priority, type, parent and people" width="420">

*The side drawer, with the board still behind it: the fields in Overview, the conversation in
Comments, the parent in Relationships, and the Flow reading and changes in Flow & History.*

A comment is written at the bottom of **Comments**, and typing `@` offers a teammate to mention
while `#` offers an issue to reference. The `#` picker starts with the active cards on the board in
view and searches the whole workspace once you type; choosing one keeps the readable title in the
composer and posts a linked chip that opens that card, including on another board. Mentions are
flat: there are no replies and no threads. The person is recorded on the comment and shown as a pill
in the sentence, and the comment appears under **Mentions** in **My work**. Clicking the mention
opens the card on **Comments** with that comment in view; the dismiss control beside it hides the
notification for you without changing the comment.

A teammate tagged with `@` in a card description also appears under **Mentions** in **My work**,
marked **Description**; clicking it opens the card on **Overview**. Dismissing it hides that row
for you in this browser without changing the description. A newly tagged teammate also reaches
their own inbox directly — no watch needed — and the card’s watchers, the email digest and webhooks
(`item.mentioned`); re-saving the same description does not notify twice. A comment mention reaches
the named teammate’s inbox the same way, saying who mentioned them in a comment on which card.
Card references and teammate tags are context only: they never affect status, rollup,
dependencies, WIP or flow.

<img src="img/guide/mention-comments.webp" alt="Comments in the card drawer showing a comment with a mention of Riley Kim marked as a pill in the sentence" width="420">

*A mention is part of the comment: the name stays in the sentence as a pill, and the person it means
is recorded on the entry.*

The card's sub-tasks are its own lines of work, under **Sub-tasks** in the drawer. A sub-task can
be given to a person and a due day right in its row — the person icon opens the people list, the
calendar icon opens the date picker — and ticking it records when it was done. A sub-task still
open past its due day warns on the card, the way the card's own missed due date does. A card can wait on another: the waiting state is read from
the two ends, so it clears when the blocker reaches Done. The drawer's **Waiting on** warning
lists those open dependency items as a list, each row showing its stage and a rose **Blocked**
badge when the linked item is blocked. In **Relationships → Depends on**, a blocked dependency
item is marked on its own ordinary row — pale rose surface, rose **Blocked** badge, reason in the
title — rather than duplicated in a separate notice.
**Mark blocked** records a reason when the work is stopped for something that is not another card.
A blocked item shows its state once in a **Blocked** callout under the title, with the reason and
**Unblock**; any other findings stay under the warning summary, which leaves the blocker out.

A card's **Files** section lists files attached to it, uploads or removes them when the person may
write to the card, and opens each file through the signed download address. Files need an instance
with a bucket or `FILE_STORE_DIR`; the demo and an instance without storage say so without
offering an upload, and the workspace **Files** view is the read-only index of everything stored.

The bell in **Overview** watches the card. A watch is one person's interest in one piece of work —
the creator, each person assigned and whoever writes a comment join without asking. A watch starts
when you make it: the card's earlier record stays in **Flow & History**, not in the inbox; only what happens
next is news. Watching is not a permission: a Viewer can watch
too. The **bell in the top bar** opens the inbox, newest first: what changed on the work you watch
and notices addressed to you directly — a comment or description mention, being assigned to a card,
or being removed from it — with the board and column, and a row opens the card where it lives.
Your own changes never arrive in your inbox or raise its unread count, even when you watch the card
or name yourself; the inbox is about what happened to your work. A direct notice needs no watch, is
not repeated when you already watch the card, and is read by the same cursor: **Mark all read**
moves it. An instance keeps the watch list and the cursor with the
account; a static build keeps both in this browser. Notifications are about cards and initiatives
you watch or notices that name you — there is no board or filter subscription. A person may also
turn email on in **Your profile → Email delivery**, choosing *as it happens*, *daily* or *weekly*;
one plain-text message per period carries the changes, assignments, mentions, due work and watched
initiatives at risk, with a link that stops it. Email is only offered when the operator configured
a relay.

Every badge a card, initiative or objective can carry is catalogued in [Warnings and signals](warnings.md),
with what raises it and what clears it.

## Initiatives

An initiative is the unit the wider organisation reads. It has no estimate and no status field: its
status is the rollup of the cards below it, and its percentage is the share of those cards that are
done.

Its **section** — Committed, In Progress, Done — is derived from the delivery rollup; the **cell**
inside the section is where a person arranged it. Dragging an initiative moves it within its section.
Another section — or a cards workflow — empty space or a card shows the no-drop cursor, and a
destination that accepts it shows the grabbing hand.
Its parent or objective is set from the **Parent** selector below Priority in Overview's expanded Details, or an
initiative parent from **Set parent…** in the card menu. The Overview selector is a searchable
dropdown grouped into **Objectives** and **Initiatives** for initiatives (a card lists only
**Initiatives**, since cards cannot serve objectives), each naming what it is with its period and
board or its category and board; it lists all applicable choices (disabled choices say why) and offers
**No parent** to clear either. **Set parent…** accepts any visible initiative the hierarchy rule allows,
including a linked band's initiative on a programme board. Discovery options have no Parent selector,
**Set parent…** or **Remove parent** control until committed. While a parent or child pick is running,
the card menu stays closed until the pick finishes, Escape cancels it, or its Cancel button ends it.

## The views

- **Discovery** — the board's working discovery flow: **Ideas**, **Explore** and **Ready to commit**
  columns. New options start at the bottom of Ideas as type None; **Option** adds one. The view
  wears a warm neutral dot-grid scratchpad canvas, a warm parchment bar with a warm-stone bottom
  stripe, deeper column washes/headers and dashed column frames; an over-limit discovery column wears the same
  rose hazard-tape **Over WIP limit** breach as Delivery, and its at-limit state uses the same
  amber **At limit** reading.
  Splits, WIP limits, policy, exit criteria and drags inside discovery behave like a cards flow,
  without Queue/Active marks. The Discovery sub-nav carries the same reading controls as Delivery —
  level of detail, **Connections**, **Activity**, **Filters** (narrowing discovery options and
  counting them), **Edit layout** and **Board settings** — with the same responsive handheld sheet.
  **Activity** and **Filters** wear the same quiet slate and indigo controls as the rest of the bar,
  not the warm Discovery fill used by **Option**.
  Each Ready to commit card carries a **Send to Delivery →** arrow action to its right: it sends
  that option, opening the delivery destination picker (or committing straight away on a Program
  board's single destination). Selecting several Ready to commit options with Shift adds **Send to
  Delivery** to the bulk bar so they can cross together; discovery bulk controls move options within
  its own flow, never roll them up or move them to another board. From Ready to commit, the
  card menu also offers **Commit to** as a nested destination menu listing the board's delivery
  flows; the drawer's **Commit…** action opens the destination picker. A Team board lists its
  Cards flows and its Initiatives flow, while a Program board has only its one Initiatives flow.
  Options carry explicit and user-entered-date warnings — **Blocked**, waiting, due dates,
  **Due before target**, late sub-tasks and **Late start** — never delivery aging or **Unowned**.
  Options cannot be dragged between discovery and delivery.
- **Delivery** — the board's existing delivery flows (`view=board`): the Initiatives flow and its
  Cards flows. Discovery options are not shown here.
- **End-to-end** is an unlisted read-only composition opened only by an explicit
  `view=end-to-end` link: discovery stages, the commitment gate and the board's delivery flows in
  one reading, with no edit controls.
- Swapping between **Discovery** and **Delivery** slides the entering board in from its side of
  the pair — Delivery from the right, Discovery from the left — as it fades in. Other views arrive
  without the slide, and reduced-motion settings make the swap instant.
- **Dashboard** — the board's delivery initiatives at a glance (discovery options and abandoned
  options raise no row, signal or warning): work progress, the target plan, the due
  date and their health, each read as its own fact. A team dashboard's **Time in column** reads
  every board flow with one filled cell per column — Discovery’s Ideas, Explore and Ready to
  commit options with counts and ages plus an open / ready-to-commit / oldest summary, then each
  cards flow’s Committed, In Progress and Done cards. Its **Needs attention** table also names each
  item's priority and leads with the highest one. The Needs attention signal tiles keep every
  label on one line, including **Late sub-task**, with their counts aligned beneath.
- **Timeline** — the board's delivery initiatives over their target dates; discovery options and
  their dates, markers, undated entries and archived counts are omitted. Each block carries its own people,
  as initials beside its dates; a bar too narrow for them keeps its title, and the names travel in
  its tooltip. The frozen Initiative column keeps its metadata on the title line above the target
  dates, with no extra metadata row: the stage dot carries status (named in its tooltip and
  accessible label), a compact coloured type/category mark names the work, an off-board child
  names its board, an owner appears when that column is on, swimlanes show dated, undated and
  archived counts, and initiatives display progress — so a row remains readable when its bar is
  outside the visible slice; a row does not repeat the board being read. A subtle focus
  control on every row with a bar scrolls the timeline so that bar is centred in view; no floating
  edge indicators are drawn over the chart. Top-level initiative rows share one left edge whether
  or not they have child rows to expand. A due date is a rose diamond on
  the row and is named beside the target dates; an item with only a due date is placed on that day.
  When the promise falls before the plan's finish — or before its only target date when there is no
  end — the diamond carries an amber ring, the block wears an amber outline and the row shows an
  amber warning mark whose tooltip and accessible name read **due before target**. A block too
  narrow to show its title still carries the outline, and the same words travel in its tooltip.
  The grid is one line per day with the weeks and months a shade stronger. The axis begins on the
  earliest dated work and ends on the latest, so it does not open on blank days before the plan; the
  first and last month headers cover only the days inside that span, and a single-day target on the final day
  labels itself to the left so its name stays in the grid. When no initiative has a date yet, the
  current-month axis still draws and its empty message sits above the weekend shading rather than
  behind it. The scale switch offers **Day**, **Week**, **Month**, **Quarter** and **Year** at
  once, with a **Fit** button for the whole work span; keyboard `+/-` steps the scale, the wheel with
  ⌘/Ctrl zooms, and `T` returns to today. **Today** scrolls back to today, and a board opens
  centered on today when today is inside its dates. **Expand all** and **Collapse all** sit in the
  frozen column just below the Initiative header and above the rows; they open or fold every
  visible initiative group and update each group chevron at once, disabling the action with
  nothing left to change. A single-day target reads as its date in its row and tooltip. A
  **Marks** legend names the target window, single-day target, due date and dashed rolled-up mark.
  The timeline also draws wait-for dependencies between visible bars with an
  arrow and a legend, turns a line red when the dependent's target start falls before the blocker's
  target finish, lets a line be selected for its explanation, and can hide the dependency layer.
  Search and a Filters panel narrow the plan by text, board, owner, stage, priority, card type,
  initiative category, tag, warnings-only and hide-done without changing the work; each choice
  carries its matching count and the result count stays beside the controls. Card type narrows
  cards while keeping their initiative headings as context; initiative category narrows swimlanes
  and includes **No category**; a tag matches any item carrying it. The same panel groups by hierarchy, board, primary owner, stage
  or priority, sorts within groups (including **Manual order**), and toggles the optional label
  columns (dates, board, type, status, owner, progress). In Manual order each row inside a group
  carries up/down buttons, a drag grip on a wide window and Alt+↑/↓ on its name; that order lives
  in the link (`tlorder`) and saved views, never in the work. The scale, grouping, sort, filters,
  columns, group expand/collapse state (`tlopen`, `tlclosed`) and dependency layer live in the URL,
  and **Views** saves named readings in this browser with Update, Delete and restore.
  A **Colour by** lens paints bars by stage (default), health, owner or board with a legend; the
  stage lens uses the same column tints and dark ink as the board's root columns, following the
  light or dark theme, and the frozen-column stage dots wear the same fill and border as the Stage
  legend swatches. The **Dependencies** toggle and its sequence-clear/dates-overlap legend sit
  together in the reading toolbar, away from Today and the scale controls, with the legend growing
  to the left so the toggle itself never moves when toggled. The toggle shows how many dependency
  lines are currently drawable and, when that count is zero, is disabled with no legend; **Conflicts only**
  narrows dependency lines to overlapping dates. Dependencies with collapsed or off-screen
  endpoints simply leave the visible layer; there is no hidden-dependency control, notice or
  secondary menu.
  Dates edit inline on every Timeline row: each dated label row shows **Target start**, **Target
  end** and **Due date** fields directly, and valid changes save at once. Invalid windows show a
  reason and leave stored dates unchanged; a stored date outside 1900–2100 is treated as undated
  rather than freezing the chart. On a narrow phone column dates keep the compact date
  sheet opened by tapping a bar. The side drawer opens deliberately from an item's title, a
  bar or marker click, or an undated row title — not from editing date fields or clicking row
  background. **Items with no dates** is a bottom Timeline section of rows with type, parent,
  status and the same inline date fields; those fields commit together when focus leaves, so a
  plan can be completed before the row moves onto the chart. There are no hover link or calendar
  icons, resize handles, drag scheduling, keyboard date nudging, selection, undo/redo, cascade or
  link authoring on the chart. Dependency lines remain visible and selectable for their detail,
  while editing a link stays in the drawer. A label's group chevron, reorder buttons and undated
  count keep their own actions; pressing another label title keeps an open drawer until the click
  lands. **Critical path**
  highlights the controlling chain in rose and draws dashed float on non-critical bars, with a
  legend and a notice when missing dates leave a link out. **Exclude weekends from scheduling**
  counts working days in the critical-path reading without hiding the calendar columns. **Copy
  link** copies the complete reading, and **Export CSV** downloads the filtered visible rows with
  the chosen label columns.
  On a **Program** board the timeline goes below
  the board's top-level initiatives: each heads a collapsible swimlane, guides in the frozen column
  tie every child to its parent, and every dated descendant — a nested initiative or a team card —
  sits on an indented row beneath it, naming the board that carries it when it differs from the one
  being read. An initiative with work
  below it also carries a dashed child range — the earliest start and latest end its descendants
  cover. When the initiative has no dates of its own, that range is its bar, dashed and explained
  as **rolled up from children** in its tooltip and in the **Marks** legend; it is derived, never
  written onto the initiative, and the row itself does not repeat "from children". A heading counts
  its dated, undated and archived descendants — or hidden dated rows while folded — so the rows on
  the chart and the drawer's breakdown reconcile. Pressing the undated count highlights that lane's
  rows in the **Items with no dates** section, scrolls the first into view and focuses its first
  date field; each row names its issue type, parent and status, shows the inline date fields, and
  opens its drawer from the title. A lane with one undated item selects it and opens its drawer
  from the count link; a multi-item lane highlights its rows and dismisses any drawer showing an
  unrelated item. The section lists wholly undated roots and every undated descendant with inline
  date fields, so undated work can be placed without opening the chart. On a **Team** board every
  initiative with work below has an expand control as well: it starts folded, and expanding shows
  its dated child cards and nested initiatives on indented rows — their dates are edited inline on
  the row, and the title opens the panel.
- **Planning** — on a team or program board, how the board's delivery initiatives have actually
  been delivered and how its open ones fit capacity and targets. Commitment is the first delivery
  leaf entering Committed and delivery is when the last leaf reaches Done; discovery options,
  their moves and abandoned options stay out of the sample, archived completed initiatives stay in
  the sample and cancelled or discarded ones do not. The header reads open, committed, delivered
  in the window, delivery time (median, p85, p95 and sample) and oldest open age. Three sections
  in the address separate the work: **Plan** holds the seeded lead-time forecasts (each open
  initiative samples a remaining delivery time from delivered-initiative history, conditioned on
  elapsed time since commitment; an inline, view-only scope chooser selects who is forecast),
  **Target timeline** over the next six calendar months comparing target months with forecast p85
  finishes, and **Target-date risk** plus **Planning gaps**; **Open initiatives** carries a
  sortable target/risk list with forecast p50/p85 and chance by target, **Initiative age by
  stage** and **Commitments vs deliveries**; **History** shows monthly throughput, delivery time
  by month, the delivery-time distribution and delivered initiatives. Every row and age dot opens
  its panel. **Definitions** opens the time glossary on demand, and each panel or forecast card
  has an info control for its explanation and trial assumptions. The history window (6, 12 or 24
  calendar months, or all history capped at two years of monthly charts) and the
  initiative-category filter are kept in the page's address. A portfolio has no own initiatives
  and no Planning view.
  Planning is separate from Flow: a team board's Flow is the cards reading, and a program
  board's Flow compares its linked workflows at a high level; both are explained in
  [Lean metrics](metrics.md).
- **Work map** — on a **team** board, the board's live delivery initiatives mapped to the people
  assigned to them directly or through the cards that roll up beneath them, plus one **Discovery**
  group for people assigned to live discovery options on the board (never one node per option, and
  option titles stay off the map and list cards). Cards stay on the board; a delivery card with no initiative
  parent contributes nobody, and people only on such cards do not appear unless they also work in
  Discovery. Live upstream dependency chains across teams appear as solid red/rose **external
  blocker** nodes carrying the work title, team and assignees, or **Unassigned** when nobody owns
  it; selecting a blocker shows its team, stage, owners, description, priority, dates, blocked
  reason and external link when present, with an **Open dependency** action and open actions on its
  related **Waits on** and **Required by** rows. Choose
  **Map** to see people, initiatives, blockers and Discovery as connected nodes, or
  **List** for the same reading grouped by initiative with Discovery as one full-width card at the
  top (the default on a phone). Use the search field to light a person, initiative, blocker, team
  or the Discovery group and their links, select a node to read its inspector, and clear the
  selection with Escape or a click on empty map space. An initiative's inspector shows **Everyone
  involved** like the Relationships tab — each person with the work they carry beneath them, and
  unassigned leaf work at the end — plus any external dependencies it waits on. A person's inspector
  groups the initiatives they are connected to, with Discovery as one row carrying its live option
  count; a compact **Direct** badge in an initiative's header marks their direct assignment, and the
  live work beneath it assigned to them is listed under the header. Selecting the Discovery group
  lists its people, each selectable, with the live options assigned to each person beneath their
  name — title and stage — and live options with nobody assigned under **Unassigned**. With an
  initiative selected, **Open initiative** opens its full item drawer beside the map; opening
  another work item switches that drawer, pressing the same open action again closes it, and
  clicking elsewhere in the Work map closes it. Those changes happen on click, not on pointer-down;
pressing the empty canvas alone leaves both in place until the click completes. The map pans
  by left- or right-button dragging, including a right-button drag started over a node, and zooms
  by wheel, pinch or the zoom and Fit map controls. On a **program** board the Work map is
  team-level: its own initiatives connect to the live team boards delivering them and to
  team-to-team dependency chains, with no people or assignees shown; selecting a team or initiative
  reads its connections, and **Open initiative** opens a program initiative in its drawer. A team's **Team dependencies** rows group repeated dependencies on the same other team in one direction into one
  row with a count; selecting it opens a dependency inspector for that team pair, with a section for
  each direction showing its program initiatives, its **Waiting work** and the work it **Depends on**,
  each openable in the drawer. The map draws one red connection per team pair with a **Dependencies**
  node carrying the combined unique item-dependency count for both directions, clear of the cards
  around it; choosing it
  opens that dependency inspector immediately, where the directions are named. Dependency connections
  carry small chevron arrowheads at the target end — external dependencies toward the blocker and
  program team dependencies toward the team depended on — with both ends marked when a team pair
  depends both ways; contribution lines and membership lines stay plain and the **Depends on**
  legend entry repeats the arrow cue. The view is read-only and derived live; nothing is saved there.
  A portfolio board does not offer it.
- **Flow** — reads delivery flows only; discovery options and moves before commitment enter no
  chart or clock. On a team board its readings are grouped into **Cycle time**, **Work in progress**
  and **Delivery & forecast** sections, with the chosen section kept in the address alongside the
  window (4 to 26 weeks, or all history), cards-flow and card-type filters. The header keeps the
  summary readings, Definitions and Export CSV above them. Cycle time covers lead and cycle
  distributions, weekly ranges and **Stage cycle time** (median, p85 and p95 per delivery stage);
  Work in progress covers **Aging WIP by stage** (open cards aged in their current stage against
  that stage's historical p50/p85, with blocked and past-p85 marks), the compact oldest-first
  **Cards in flight** list with stage-p85 bars, weekly **WIP and age** with its summary and folded
  table, and cumulative flow; Delivery & forecast covers throughput, net flow, a service level you
  can read from either end (a confidence gives the days, a duration gives the share) and a forecast
  of when the open work could finish. **Definitions** opens the time glossary on demand and each
  chart's info icon explains that chart, keeping the definitions and long chart notes out of the
  reading. A program board's Flow is a higher-level comparison of its linked workflows: each linked
  delivery workflow shows in flight, delivered, lead time, cycle time and flow efficiency, and each
  initiatives workflow shows open committed initiatives, delivered, delivery time and the oldest
  open initiative; discovery flows are ignored. The same window is in the address, each
  workflow is read independently from its own board, and the overview carries no detailed charts,
  forecast or CSV export. A portfolio board offers no Flow view. The definitions and the reasoning
  are in [Lean metrics](metrics.md).
- **Archive** — work that has left this board. Each board has its own archive, and it lists only
  the work filed from that board. A card in a Done column is **archived** and recorded as
  **Completed**; unfinished delivery work is **cancelled** and recorded as **Cancelled**; every
  discovery option filed away is **discarded** and recorded as **Discarded**. None claims it was
  finished. A cancelled delivery item restores to its previous cell, and a discarded option
  restores to its previous discovery cell (or its stage's first cell when that cell was removed).
  Cancelling and discarding ask for an optional reason, which is kept in the item's history.
  Filing a parent files its whole subtree: finished work is archived, unfinished delivery work is
  cancelled, discovery options are discarded, and a parent with cards below asks first. The
  archive keeps that one fact, not the column the work sat in, and either item can be restored. A
  child cannot be restored while its parent is still filed away; restore the parent first. Finished
  work stays on its board until a person files it; nothing is auto-archived. In a cards flow, the
  **Done** column header offers **Archive done** to file the live cards in that column (and its
  split or folded cells) for that flow only. There is no board-wide **Archive done** button: a card
  is also archived, cancelled or discarded from its own menu.

**My work** sits under your name in the top right and opens as a second right-hand sidebar beside the
board. Clicking a card opens its item panel
beside the list; My work stays where it is, so navigating the work does not lose the list.

Objectives and key results live on a **Portfolio** board: each objective can map an eligible
top-level initiative directly while reading, without changing any initiative's parent; mapped
initiatives are read in the focused objective's mapped-initiative rows beneath, not repeated
beside the picker. The **Objectives** rail and the focused detail read each objective's key
results, coverage, completeness and health as one master–detail inspector: the rail carries the
health, progress and done count, while the focused detail leads with its description and key
results, then one row per mapped initiative beneath; each row expands to show its **Issues with
warnings**, naming the specific issues with warnings with links to the issue and to its board. At
the top of the board, a period summary names the active period (or the nearest upcoming or most
recent past one), shows time left or ended, and an elapsed bar. Objective health sits at the top of
the **Objectives** rail on the left as four separate status tiles — On track, Watch, At risk and No
coverage — so it summarizes the whole objective list rather than the selected detail card; the
objective, key-result and mapped-initiative counts stay in the rail, mapped-initiative heading and
focused detail below. Past, active and upcoming periods are labelled wherever periods are read. To move or clear its objective, open the initiative on its own board and use the **Parent**
selector in the side drawer; the portfolio board itself opens no card drawer. A nested initiative searched there is shown disabled with **Nested
under &lt;top-level initiative&gt; — map &lt;top-level initiative&gt; instead**.
Choose **Edit objectives** to add, move, copy or reorder the selected period's objectives and
write their key results and descriptions; editing stays in the main board UI and changes wait in
a draft until **Save**, while **Cancel** or Escape discards them. Choose **Periods** beside it to
open the separate Periods window, where periods are named, dated, edited and deleted without
entering Edit objectives; Delete period stays visible and is disabled while an objective is
committed to that period. The read-mode period summary keeps a wide **Period** picker to switch
the displayed period and its objective set, showing each period’s name on its own line above its
dates; its focus label sits above the picker on the same left edge so the picker does not jump
when the period changes. Portfolio titles are bold and stepped in size from the focused objective
down through the rail and mapped-initiative rows, with medium-weight prose and bold labels. A **period** is a record with a window: set its start and end dates once, and every
objective committed for it is due then. A period reads as **Active**, **Upcoming** or **Past**
against today (or **No window** when undated); its header shows the time left or countdown and an
elapsed bar. An objective has no target date of its own. [Board types](board-types.md)
walks through periods, key results and mapping an initiative to an objective.

## On a phone

A phone is for looking things up and for small changes: moving a card, writing a comment, setting a
field. The layout changes below 640 px wide, and it changes in a window that is wide but short, such as
a phone turned sideways. Nothing is stored differently, and a wide window with a mouse looks and
behaves as before.

The top bar is one row: the board's name, **New**, the inbox and **More**. The views — Board, Dashboard,
Timeline, Planning and Flow on a team or program board — are a bar at the bottom of the screen, with the current
one marked. **More** holds what the narrow bar leaves out: the search over the workspace,
**Commands**, **Work map**, **Archive**, the board's **Search** view, **My work**, **Board settings**
and **Edit board**. The Work map opens as a list on a phone and switches to the pan-and-zoom map
from its Map/List control. Menus open as sheets from the bottom edge, with a
**Close**; a tap outside them, or Back, returns. The card panel, **Filters**, the activity list and
**My work** cover the whole screen, and what is behind them waits until you close them.

A flow shows **one column at a time**. A strip above it lists the flow's columns in order; tap one to
bring it into view, or swipe the board sideways. A column that is collapsed is in the strip and is not a
page. At **Mini** the columns all show at once, as an overview, and a column's name may wrap onto two
lines. The **Detail** button in the toolbar sets the level, and **Board actions** holds the rest of the
toolbar.

To move a card, **press and hold** it for a moment: it lifts. Drag it to the cell you want, or hold it at the
edge of the flow and the board pages to the next column; hold it at the top or bottom
of the board and the board scrolls. Every top-level column keeps its stage-tinted header. A split
container — top-level or nested — shares that stage tint, a layout glyph and a no-drop cursor, so it
reads as a group rather than a drop target; the leaf cells inside splits keep the plain solid cell
header and take the card. Let go to drop it. A press that you let go without moving opens the
card's menu instead, and a swipe that starts on a card scrolls the board and lifts nothing. If you would
rather not drag, the card's menu has **Move to**, which lists every column the card can go to, and the
card panel has a **Column** control beside **Status** on every device. A mouse still drags after a few
pixels, as on a wide screen.

All of these go through the same rule as a drag with a mouse: a column's WIP limit, the reason
dialog and the exit criteria of the cell a card is moving forward from apply, and a move that is
refused says why. Moving a card backwards to an earlier stage is not blocked by exit criteria.

**Select** in the card's menu starts a selection. While one exists, a tap adds or removes a card, and the
bar at the bottom shows how many are chosen, **Actions** and **Done**.

A phone is not for designing a board. **Edit board** is in **More**, and it works, but splitting a
column, setting limits and arranging lanes is work for a wide window, where the whole flow is in view.

## Keeping a copy

A **template** is a board design without its work, and only the two boards that *have* a design can
be one. For a **team** board it keeps the cards flows — their names, columns and limits — and the
initiatives flow the cards roll up through. For a **program** board it keeps the initiatives flow and
its cells. A **portfolio** is never a template: its surface is its
objectives, their coverage and the three typed delivery columns that roll the work up. The three typed sections of the initiatives flow keep the app's names and order in every
template — what a designer adds is the cells within them — and the initiatives flow is fixed at the
top, above every cards flow. A team's template also carries its **initiative categories** — colour
and icon included — so a board made from it starts with the same labels. **Edit** opens the design
as a draft: **Save** keeps it,
and **Cancel** (or closing the dialog) reverts to what was there. The app ships a collection: **Basic Kanban**, **Personal
Kanban**, **Scrumban**, **Shape Up**, **Incident Response**, **Design Sprint**, **Feature Flow**,
**Scrum**, **Upstream Kanban** (one delivery flow with three stages), **Marketing**,
**Sales Pipeline**, **Hiring** and **Onboarding**. A template is managed from the **Templates**
destination in the Workspace Home rail — filter by board type, open a card to preview it and use
**Use template** there (or from the card's kebab menu), **Open design** to edit it, or kebab
**Rename**, **Duplicate** / **Delete template** — so the new-board dialog itself asks only for a
name and a board type.

**Workspace settings → Workspace data → Export** downloads the whole workspace as JSON; **Import…** replaces it with a file, after
a confirmation. A workspace administrator's **Workspace** tab is a two-column overview: the
workspace name under **This workspace** and **Workspace data** with storage used, quota,
import and export on the left; factual **At a glance** counts for boards, cards, initiatives and
people and the three newest **Recent snapshots** with **Restore** on the right. Saving a new workspace
name updates the top bar, the instance sign-in surface and the browser page title straight away,
and survives a reload; the demo keeps **Kanban Toolkit** as its name. The demo keeps its Snapshots
and Workspace data tabs. **Board settings → Export → Export CSV** writes a board’s cards as a table. On an instance the server holds
the same workspace, and [backup](backup.md) is the operator's copy of it. **Workspace settings →
Backups** names the server directory holding database copies and lets an instance administrator
choose another path for future copies.

## What the server keeps, and what it does not

On an instance the workspace lives on the server, not in one browser. Two documents are saved
there: the **design** — boards (including each board's category and labels), flows, lanes and
where every card sits — and the workspace's **words**: card types, board templates, board
categories, board labels, objectives and key results. Mapping an initiative to an objective is
its own relationship write, so the choice survives a reload and reaches every device. A type
renamed on one machine is renamed on every machine; a template made on one is there at the next
reload; a category or label renamed on one machine renames everywhere.

The two permission layers are the account role — **Admin**, **Board Creator** or **Board Reader** —
and the per-board role — **No Access**, **Reader**, **User**, **Manager** or **Administrator**.
Board Readers are read-only everywhere and cannot comment. Board Creators may create boards and
manage boards they create; account Admins administer the account and every board. Which vocabulary
a person may change is checked list by list: a board manager or administrator for a board’s card
types, `board.design` for board categories and labels, `template.manage` for templates,
`objective.write` for objectives and key results and
for showing a portfolio objective's direct map and remove controls, and `item.attribute` for
changing the attribution itself. A
change the server refuses is said in words beside the control that made it, and the edit stays in
this browser.

**Saved views**, the per-board card detail, sort, grouping and density, and **collapsed columns** stay
on the device: they describe one person's screen, not the workspace, so none is written back to
it. A shared view link carries only a self-contained snapshot of the view, with no identity, saved
entry or role check; role-scoped shared views stored on an instance are not offered.

Accounts, invitations and roles belong to the instance: they are managed on its **Workspace
settings** screen, reached from the shared workspace rail (or the account menu's **Admin** entry).
**Workspace settings** is an organisation-level place, not a screen inside a board: opening it
leaves the board, so the top bar shows no board navigation while it is open, and the logo or the
rail is the way home. [Install](install.md) and [configure](configure.md) are how
the application is run in the first place.
