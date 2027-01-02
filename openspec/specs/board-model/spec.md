# board-model Specification

## Purpose

Defines the fixed shape every board's work is read through: typed stages, flows, placements and rollups.

## Requirements

### Requirement: Unfinished delivery work is cancelled

On a delivery board, the card menu, drawer More menu and bulk bar SHALL label filing a live unfinished
card or initiative **Cancel**, never **Discard**, and its confirmation SHALL ask an optional reason
with **Keep** as the dismissal. Confirming SHALL leave the board, record the item in the board's
Archive as **Cancelled** and write a `cancelled` history entry with the reason.

#### Scenario: Cancelling a delivery card

- **WHEN** a person cancels an unfinished delivery card with the reason Superseded by the new invoice flow
- **THEN** the menu and drawer offered Cancel and no Discard or Archive
- **AND** the item leaves the board, the Archive row reads Cancelled, and its history reads Cancelled with the reason
- **AND** restoring it returns it to its cell

#### Scenario: Cancelling a parent

- **WHEN** a person cancels an unfinished delivery initiative that has children
- **THEN** the confirmation names the cascade and explains that finished work is archived and unfinished work cancelled
- **AND** the finished children are archived and the unfinished children are cancelled

#### Scenario: A mixed selection

- **WHEN** a person cancels a selection containing finished and unfinished delivery work
- **THEN** the finished work is archived and the unfinished work is recorded as Cancelled

### Requirement: Cancelled delivery work reads as cancelled

A cancelled delivery item SHALL be left out of progress rollups and initiative health SHALL report it
as **1 cancelled** or **N cancelled** with a reason saying it was cancelled. The drawer SHALL badge
the child as `cancelled` and the archived item banner SHALL read **Cancelled**.

#### Scenario: A cancelled child under an initiative

- **WHEN** an unfinished card under an initiative is cancelled
- **THEN** the initiative's health reads 1 cancelled and not 1 discarded
- **AND** the drawer labels the child cancelled

### Requirement: A card is one item with one placement per board

A card SHALL keep its identity, history and relationships when it moves. Its board and cell SHALL be a placement, not a copy of the item.

#### Scenario: A card moves between cells

- **WHEN** a card moves from Committed to Dev
- **THEN** it is the same card with the same id and history
- **AND** its placement now names the Dev cell

#### Scenario: A card is on two boards

- **WHEN** the same card is placed on two boards
- **THEN** each board has its own placement
- **AND** editing the card on one board is visible on the other

### Requirement: An initiative's section is derived from its work

An initiative's status and section SHALL be derived from the rollup of the leaves below it. They SHALL NOT be fields a person enters.

#### Scenario: The work below moves

- **WHEN** every leaf below an initiative reaches Done
- **THEN** the initiative reads as Done without a status edit

#### Scenario: The work is partly under way

- **WHEN** one leaf below an initiative is In Progress and another is Backlog
- **THEN** the initiative reads as In Progress
- **AND** the Backlog leaf still counts in the rollup's size

### Requirement: An initiative has no estimate of its own

An initiative's size SHALL be the sum of the sizes of the items below it. An estimate SHALL NOT be accepted on the initiative itself.

#### Scenario: An initiative is given an estimate

- **WHEN** a caller tries to write an estimate on an initiative
- **THEN** the field is refused
- **AND** a card's own estimate remains available

### Requirement: A card type may carry an icon beside its name

A card type SHALL be a label, a colour and MAY carry one icon from the curated set. When set, the icon SHALL stand beside the type's name in menus and the header strip's icon tone on a card face. When absent or unknown, a card type SHALL draw the default Card check-square glyph and the reserved Initiative type the default Launch rocket glyph, both in its colour. The icon SHALL affect only display, never columns, status, rollup, WIP, filters or metrics. None SHALL never carry one.

#### Scenario: A bug beside its name

- **WHEN** the Bug type carries the bug icon
- **THEN** a bug card's face shows the icon beside **BUG** in the strip's icon tone
- **AND** the drawer's type menu shows the same icon beside **Bug**

#### Scenario: No icon, no mark

- **WHEN** the built-in None type is shown
- **THEN** it draws no icon or colour dot

#### Scenario: A non-None card type without a custom icon

- **WHEN** a non-None card type carries no custom icon or an unknown one
- **THEN** its header strip, Compact accent and menu row show the Card check-square glyph in its colour
- **AND** no colour dot is drawn beside it

#### Scenario: The reserved Initiative type

- **WHEN** the Initiative work type carries no custom icon
- **THEN** its mark is the Launch rocket glyph in its colour

#### Scenario: The icon is chosen where the type is

- **WHEN** a person edits a card type in Board settings, on the Cards tab
- **THEN** its combined appearance trigger opens the colour presets and Default icon plus every curated glyph
- **AND** choosing an icon or Default icon updates the row at once

### Requirement: The board bar offers Edit layout before Board settings

The **Board** menu in the board bar SHALL offer **Edit layout** before **Board settings**, in the wide bar and narrow-window menu alike, and the command palette's action SHALL use the same words. **Edit layout** SHALL open the lane and flow editor; **Board settings** SHALL open the settings dialog. Their permissions SHALL NOT change.

#### Scenario: The pair, in order

- **WHEN** a person opens the Board menu on a board they may design and set up
- **THEN** **Edit layout** stands before **Board settings**

#### Scenario: The narrow window

- **WHEN** the bar's actions step into the More actions menu
- **THEN** **Edit layout** still precedes **Board settings** there

### Requirement: Card types and initiative categories are created from behind their buttons

Board settings' **Cards** tab SHALL NOT show the new-card-type form until **New card type** is
pressed, its **Initiatives** tab SHALL NOT show the new-initiative-category form until
**New initiative category** is pressed, and its **Tags** tab SHALL NOT show the new-tag form until
**New tag** is pressed. Opening a form SHALL focus its name field. Creating the type, category or
tag, or cancelling, SHALL close the form again. Enter in the name field SHALL create; Escape SHALL
cancel.

#### Scenario: The tab at rest

- **WHEN** a person opens Board settings on the Cards or Initiatives tab
- **THEN** Cards lists the card types and Initiatives lists the board's initiative categories
- **AND** neither creation form is shown, only its button

#### Scenario: Creating a type

- **WHEN** a person presses **New card type**, names the type and confirms
- **THEN** the type exists, the form closes, and the new type stands in the list

#### Scenario: Creating a category

- **WHEN** a person presses **New initiative category**, names the category and confirms
- **THEN** the category exists, the form closes, and the new category stands in the list

#### Scenario: Creating a tag

- **WHEN** a person presses **New tag**, names the tag and confirms
- **THEN** the tag exists, the form closes, and the new tag stands in the list

### Requirement: Board settings keeps one size and separates Cards from Initiatives

The Board settings dialog SHALL keep the same width and height on every tab, capped by the viewport,
with content scrolling inside. Team boards SHALL offer **General**, **Cards**, **Initiatives**,
**Tags** and **Export**; program boards add **Boards** and omit Export; a portfolio offers only
**General**. **Cards** holds card types and the default; **Initiatives** holds the board's own
initiative categories; **Export** holds the CSV download.

#### Scenario: Switching tabs keeps the window still

- **WHEN** a person switches Board settings between General, Cards, Initiatives, Tags and Export
- **THEN** the dialog’s width, height and position are unchanged

#### Scenario: Cards and Initiatives are separate sections

- **WHEN** a person opens the Cards tab
- **THEN** it lists card types and the default card type only
- **AND** the initiative categories and **New initiative category** are on the Initiatives tab

#### Scenario: Export has its own tab

- **WHEN** a person opens Board settings on a team board
- **THEN** **Export** is its own tab holding **Export CSV**
- **AND** the General tab holds the board’s identity, policy and template without export

#### Scenario: A portfolio keeps its two tabs

- **WHEN** a person opens Board settings on a portfolio
- **THEN** only General is offered
- **AND** no Boards tab or Linked workflows section is shown

### Requirement: A type's icon is picked from a popover, like its colour

A card type, initiative category or tag SHALL edit colour and icon in one popup opened from a trigger showing its mark and a chevron. The popup SHALL offer the eighteen colour presets, **Default icon** (or **No icon** for a tag), every curated glyph, and **Done**. Choosing SHALL update at once and keep it open; Done, Escape, an outside press, or an outside scroll or resize closes it without closing Board settings, returning focus to the trigger. Wheel or scrollbar movement inside keeps it open.

#### Scenario: Picking a glyph

- **WHEN** a person opens the appearance trigger for a type and chooses a glyph
- **THEN** the popup stays open and the trigger shows that glyph

#### Scenario: Returning to the default

- **WHEN** a person opens the appearance trigger for a type or category and chooses Default icon
- **THEN** the popup stays open and the trigger shows the category default glyph

#### Scenario: Leaving the panel alone

- **WHEN** a person presses Escape with the combined appearance popup open
- **THEN** the popup closes, the settings dialog stays open, and the trigger holds focus

#### Scenario: Finishing with Done

- **WHEN** a person presses Done in the combined appearance popup
- **THEN** the popup closes, the settings dialog stays open, and the trigger holds focus

#### Scenario: Scrolling inside the popup

- **WHEN** a person wheels over the popup or scrolls it inside in a short window
- **THEN** the popup stays open and scrolls internally only when the viewport is short
- **AND** at desktop heights its full colour and icon content fits without a scrollbar

#### Scenario: Colour and icon in one visit

- **WHEN** a person opens an initiative category's appearance popup and chooses Rose and the Bug icon
- **THEN** the trigger updates colour and icon without closing the popup
- **AND** Escape closes it and returns focus to the trigger

#### Scenario: Settings and templates share the combined control

- **WHEN** a person edits or creates a card type, initiative category or tag in Board settings, or edits categories and creates types in a template editor
- **THEN** its mark trigger opens the same combined colour-and-icon popup
- **AND** no separate colour or icon trigger sits beside it

### Requirement: Save is offered only once the design has changed

While Edit layout is open, **Save** SHALL be disabled for as long as the design on screen matches the board as it was when Edit layout was entered, and SHALL become enabled as soon as it differs. Undoing every change SHALL disable it again. **Cancel** SHALL remain available throughout and SHALL exit edit mode, restoring the board as it was.

#### Scenario: Entering Edit layout afresh

- **WHEN** a person opens Edit layout and changes nothing
- **THEN** **Save** is disabled
- **AND** **Cancel** is the way out

#### Scenario: The first real change

- **WHEN** a person splits, renames, adds, moves or removes a lane
- **THEN** **Save** becomes enabled
- **AND** pressing it keeps the design and exits edit mode

#### Scenario: Changed, then changed back

- **WHEN** a person renames a lane and then renames it back to its original name
- **THEN** **Save** is disabled again

### Requirement: A tag may carry an icon beside its name

A tag SHALL be a name and a colour, and MAY carry one icon from the curated set. When set, it SHALL
stand beside the tag's name in the tag's colour wherever read beside its colour; when absent or
unknown, nothing SHALL be drawn or reserved in its place, including drawer summary and field chips
and search tags. It SHALL NOT affect filtering, status, rollup or metrics.

#### Scenario: A shield beside security

- **WHEN** the *security* tag carries the shield icon
- **THEN** a card wearing it shows the shield beside **security** in the tag's colour
- **AND** the tag picker offers it with the same shield beside its name

#### Scenario: No icon, the reading as before

- **WHEN** a tag carries no icon
- **THEN** its chips, picker rows and filter rows read exactly as they did before
- **AND** no blank slot is reserved before its name in drawer chips, summary tags or search results

#### Scenario: The icon is chosen where tags are

- **WHEN** a person opens a tag's combined appearance trigger in Board settings, on the Tags tab
- **THEN** the popup offers the colour presets and No icon plus each curated glyph
- **AND** choosing one stands beside the tag's name in the settings list itself

### Requirement: A tag is edited like a card type, behind Save and Cancel

In Board settings, a tag's row SHALL display its colour, icon and name read-only, with an edit control. Pressing it SHALL swap in a single edit row — colour, icon, name — whose changes commit together on **Save** and are discarded on **Cancel**; until Save, the tag as read anywhere else SHALL NOT change. Escape in the name field SHALL cancel.

#### Scenario: Abandoning a rename

- **WHEN** a person opens a tag's edit row, renames it and cancels
- **THEN** the tag keeps its old name everywhere, cards included

#### Scenario: Saving colour, icon and name together

- **WHEN** a person recolours a tag, picks an icon and renames it, then saves
- **THEN** all three changes appear together on every card that wears the tag

### Requirement: An in-use tag can be deleted, with a warning

Deleting a tag that items still wear SHALL first warn, naming how many items wear it and saying the tag will be removed from all of them. Confirming SHALL delete the tag and remove it from every item that carried it. A tag nothing wears SHALL delete without the warning.

#### Scenario: Retiring a word in use

- **WHEN** a person deletes the *security* tag while three cards wear it, and confirms
- **THEN** the tag is gone from Board settings
- **AND** no card wears it any longer

#### Scenario: Not confirmed, nothing moves

- **WHEN** a person cancels that warning
- **THEN** the tag and every card wearing it are unchanged

### Requirement: A checklist entry may carry a person, a due day and a completion time

A sub-task SHALL optionally carry who it is for (a person), the day it is due, and — while ticked — when it was ticked. Ticking a sub-task SHALL stamp its completion time; unticking SHALL take it away. None of the three SHALL affect status, rollup, WIP or filters. Where a person reads them — the drawer's section, the card foot — they SHALL be named **Sub-tasks**.

#### Scenario: Ticked with a time

- **WHEN** a person ticks a sub-task
- **THEN** the sub-task records when it was ticked
- **AND** unticking it removes that time again

#### Scenario: Given to a person for a day

- **WHEN** a person sets a sub-task's assignee and due date
- **THEN** the entry row shows the person's initials and the due day
- **AND** both survive a reload and a round trip through the server

#### Scenario: Named as sub-tasks

- **WHEN** a person opens a card that carries sub-tasks
- **THEN** the drawer's section is headed **Sub-tasks** and the card foot's title names them so

### Requirement: Entry person and date are set from a calendar popover

The calendar button on a sub-task SHALL open a date picker directly, rendered by the app and positioned wholly inside the viewport wherever the sub-task sits. A separate person control SHALL open a menu of Nobody and the workspace's people — avatar slot and aligned name per row, current assignee ticked — and SHALL show the assignee's avatar, or the generic person icon when none. Choosing a day SHALL set the sub-task's due date; choosing Nobody SHALL clear its person.

#### Scenario: Picking a day

- **WHEN** a person clicks a sub-task's calendar icon and chooses a day
- **THEN** the sub-task shows that due day beside its text
- **AND** the picker was fully inside the viewport

#### Scenario: Clearing the day

- **WHEN** a person presses Clear date in the picker
- **THEN** the sub-task no longer shows a due day

#### Scenario: Giving the entry to a person

- **WHEN** a person chooses a name from the sub-task's person menu
- **THEN** the sub-task's person control shows that person's avatar

### Requirement: An open sub-task past its due day warns on its card

An open sub-task past its due day SHALL raise a warning on its card — *N late sub-tasks*, risk tone — in the drawer, on the card face and in the attention reading, from one rule. Its row SHALL show the late reading. A ticked sub-task SHALL NOT warn; one dateless SHALL say nothing. It SHALL NOT affect status, rollup, WIP or metrics, nor flag an initiative above.

#### Scenario: The day passes with the line still open

- **WHEN** a sub-task's due day has passed and it is still unticked
- **THEN** its card carries a *late sub-tasks* warning naming the count
- **AND** the sub-task's row shows how late it is instead of the bare day

#### Scenario: Ticked late is finished, not late

- **WHEN** a sub-task is ticked after its due day
- **THEN** no late warning is raised for it

#### Scenario: No day, no warning

- **WHEN** a sub-task carries no due day
- **THEN** nothing about it is raised, however old the card is

### Requirement: Removing a lane or cell happens immediately in Edit layout

In Edit layout, **Remove lane** lives in the lane's **Layout options** menu. Pressing
**Remove lane** on a removable cards lane or initiatives cell SHALL remove it at once without a
confirmation dialog. A cards lane holding cards SHALL keep its disabled control; the saved or
cancelled design SHALL otherwise behave as before.

#### Scenario: An empty cards cell is removed

- **WHEN** a person presses **Remove lane** in the cell's Layout options menu in Edit layout
- **THEN** the cell disappears at once and no confirmation dialog opens

#### Scenario: An occupied cards cell is refused

- **WHEN** a person opens Layout options on a cards cell holding cards
- **THEN** **Remove lane** is disabled and says the cell holds cards

#### Scenario: An initiatives cell is removed

- **WHEN** a person presses **Remove lane** in an initiatives cell's Layout options menu in Edit layout
- **THEN** the cell is removed at once, its initiatives moving beside it, with no confirmation dialog

### Requirement: A cards-flow lane may be Queue or Active

A cards-flow lane SHALL be **Queue** or **Active**. With no mark on it or any ancestor it SHALL
take its stage default: **Queue** in Committed, **Active** in In progress and Done. The kind is set
in lane settings, inherited from the nearest marked ancestor, and recorded on each move; it is a
label only (no move held, status, rollup, WIP or filter affected). Template lanes carry the same
mark onto boards made from them and back on save.

#### Scenario: A queue, marked

- **WHEN** a team marks its Ready lane Queue in the lane settings
- **THEN** the lane header shows the queue mark
- **AND** cards moved into it are recorded as landing in a queue lane

#### Scenario: Backlog and Not Started default Queue

- **WHEN** a cards lane in Committed carries no kind of its own or from an ancestor
- **THEN** it reads Queue and its header shows the queue mark

#### Scenario: Unmarked reads Active

- **WHEN** an unmarked cards lane sits in In progress or Done
- **THEN** it reads Active

#### Scenario: A split inherits

- **WHEN** a Queue lane is split
- **THEN** each cell it becomes reads as Queue until marked otherwise

#### Scenario: Parent and child, each marked

- **WHEN** a parent lane is Queue and one cell beneath it is marked Active
- **THEN** that cell reads Active and its unmarked siblings read Queue
- **AND** re-marking the parent re-reads on every unmarked descendant

#### Scenario: A template's queues arrive with the board

- **WHEN** a board is made from a template whose lane is marked Queue
- **THEN** the new board's lane is marked Queue in its header
- **AND** saving that board as a template keeps the mark

#### Scenario: No kind on the initiatives flow

- **WHEN** a person opens the lane settings of an initiatives-flow lane
- **THEN** no kind option is offered there

### Requirement: A cell may list exit criteria

A cell SHALL optionally list exit criteria: at most 50, each with an id and a text of at most 2,000
characters. A board template SHALL NOT carry them. A copied flow, a duplicated lane and a
duplicated board SHALL give each criterion an id of its own.

#### Scenario: A cell is given criteria

- **WHEN** a person adds two criteria in a cell's lane settings
- **THEN** the cell keeps both criteria after the design is saved and read back
- **AND** the card drawer lists them for a card in that cell

#### Scenario: Criteria beyond the ceiling are dropped

- **WHEN** a cell is written with 60 criteria
- **THEN** the cell keeps its first 50

#### Scenario: A copied cell gets fresh criterion ids

- **WHEN** a cell with criteria is copied by duplicating the lane, copying the flow or duplicating its board
- **THEN** every criterion in the copy has the same text and a new id

### Requirement: A card may tick the exit criteria of its cell

A card SHALL optionally carry ticks on criteria, at most 500, one per criterion, each with the time
and optionally who and a note. A tick SHALL stay on the card when it leaves the cell. The card
drawer SHALL list the criteria of the cell the card sits in on the open board, and no such section
when that cell lists none. A tick SHALL NOT affect status, rollup, WIP or warnings.

#### Scenario: A criterion is ticked and the card moves on

- **WHEN** a person ticks every criterion in the card drawer and moves the card to another cell
- **THEN** the card moves without being held
- **AND** the card keeps the ticks

#### Scenario: No criteria, no section

- **WHEN** a card sits in a cell that lists no exit criteria
- **THEN** the card drawer shows no Exit criteria section

#### Scenario: A tick on an unknown criterion is refused

- **WHEN** a card is asked to tick a criterion no cell lists
- **THEN** nothing is written

### Requirement: Policy comes before Exit criteria in a cell's settings

A cell's settings popover SHALL place **Policy** before **Exit criteria**. Its Kind helper SHALL NOT
mention the default Queue stages, and its Policy field SHALL NOT carry an info-icon hint. The fields,
values, actions and save/cancel behavior SHALL remain unchanged.

#### Scenario: Reading a cell's settings

- **WHEN** a person opens a cell's settings in Edit layout
- **THEN** Policy appears above Exit criteria
- **AND** neither the default-queue helper nor the info-icon hint is shown

### Requirement: Column properties pairs WIP limit with Kind

The lane settings popover SHALL place **WIP limit** and **Kind** on one row whenever both are offered, with WIP limit first and Kind beside it. Its kind options SHALL be labelled **Active** and **Queue** only, with no explanatory description text. The values, save behavior and remaining fields SHALL remain unchanged.

#### Scenario: Opening Column properties on a cards cell

- **WHEN** a person opens Column properties on a cards cell that offers both fields
- **THEN** WIP limit and Kind sit on the same row, WIP limit first
- **AND** the Kind options read only Active and Queue
- **AND** the other fields keep their order and behavior

### Requirement: Exit criteria are inherited by child cells

A lane's effective exit criteria SHALL be its own plus every ancestor's, root first with duplicate
ids read once. Child cells SHALL show, tick and enforce inherited criteria on cards, in drawers
and in the drag preview; a parent's edit SHALL update its descendants without copying. Settings
SHALL edit only that lane's own list, a child that only inherits criteria SHALL NOT gain a lane
info control from them, and a tick SHALL stay on the card.

#### Scenario: A parent lane reaches its child cells

- **WHEN** In Progress lists exit criteria and its child cells Dev and Test list none
- **THEN** cards in Dev and Test show those criteria and their drawers name the applying parent
- **AND** a forward move from Dev is refused until the inherited criteria are ticked
- **AND** neither child gains a lane info control from the inherited criteria alone

#### Scenario: Child and parent criteria combine

- **WHEN** a child cell adds its own criterion beneath a parent lane's list
- **THEN** the card shows the parent's criteria first and the child's after them
- **AND** the gate requires both to be ticked

#### Scenario: Editing the parent updates children

- **WHEN** a criterion on a parent lane is changed or removed
- **THEN** its child cells read the change without copying criteria into the children

### Requirement: A card cannot move forward out of a cell with an unticked exit criterion

A card SHALL NOT leave a cell with unticked exit criteria unless the move goes backwards to an
earlier stage. A criterion SHALL apply only when the move leaves the lane listing it. Moves within
the same cell or to an earlier stage SHALL remain allowed. Otherwise a refusal SHALL name the
source cell and unticked count with `exit_criteria_open` and `{ laneId, laneName, remaining }`.

#### Scenario: An unticked criterion stops the move

- **WHEN** a card in a cell with two criteria has one ticked and is dragged to a later-stage cell
- **THEN** the card stays in its cell at its place
- **AND** the refusal says the cell has 1 unticked exit criterion

#### Scenario: Moving backwards still works

- **WHEN** a card in a cell with unticked criteria is moved to an earlier-stage cell
- **THEN** the card moves and no exit-criteria refusal is raised

#### Scenario: Repositioning inside the cell still works

- **WHEN** a card in that cell is dropped at another place within the same cell
- **THEN** its position changes and it stays in the cell

#### Scenario: All criteria ticked

- **WHEN** every criterion of the cell is ticked and the card is moved to another cell
- **THEN** it moves and keeps its ticks

#### Scenario: Entering a cell that lists criteria

- **WHEN** a card in a cell with no criteria is moved into a cell that lists criteria
- **THEN** the card moves; only the cell being moved forward out of is checked

### Requirement: Exit-criteria refusals are uniform and cannot be waived

Every forward move path — drag, the card menu, the panel's Column control, bulk move, command
palette, `/api/v1` and MCP — SHALL refuse in the same words, before the WIP policy. A backward move
to an earlier stage SHALL pass. A WIP reason SHALL NOT waive the gate. The app SHALL announce the
refusal as it does a blocked WIP move, and a tick SHALL stay on the card after it leaves.

#### Scenario: The API refuses in the domain's words

- **WHEN** a token moves a card whose current cell has an unticked criterion to a later stage
- **THEN** the answer is `422` with error code `exit_criteria_open` and details naming the cell and `remaining`

#### Scenario: The API allows a backward move

- **WHEN** a token moves that card to an earlier stage
- **THEN** the answer is `200` and the card moves

#### Scenario: A WIP reason does not waive it

- **WHEN** the destination is full under `justify` and the card's cell has an unticked criterion
- **THEN** the move is refused for its exit criteria before a reason is asked

#### Scenario: A bulk move is refused whole

- **WHEN** a forward group move includes a card whose cell has an unticked criterion
- **THEN** no card in the group moves and the refusal says why

### Requirement: A card face shows its cell's exit criteria progress

A card whose cell lists exit criteria SHALL show them at each detail level: at Full a tickable
checklist below the footer, at Summary and Compact a chip with counts, and at Mini no marker while
the tile's accessible name and hover layer carry the counts. Pressing a checklist row SHALL toggle
its criterion without opening or dragging it, and rows SHALL be disabled when read-only. The
reading SHALL be amber while any is unticked and emerald once all are ticked. No criteria SHALL
draw no indicator.

#### Scenario: An open criterion on a Full card

- **WHEN** a Full card in a cell with two exit criteria has one ticked
- **THEN** the checklist sits below the card footer, lists both criteria and reads 1/2 in amber
- **AND** pressing the unticked row ticks it without opening or dragging the card
- **AND** the row is disabled when the card is locked or read-only

#### Scenario: All criteria ticked

- **WHEN** every criterion of the card's cell is ticked
- **THEN** the indicator is emerald and reads the full count
- **AND** its title says the card is ready to move on

#### Scenario: The indicator follows the detail level

- **WHEN** the board is drawn at Summary, Compact or Mini detail
- **THEN** Summary shows the chip in its footer band
- **AND** Compact shows its compact icon-and-count chip with the words in the accessible name
- **AND** Mini shows no marker, while its accessible name and hover layer carry the counts

#### Scenario: A cell with no criteria

- **WHEN** a card sits in a cell that lists no exit criteria
- **THEN** no exit-criteria indicator is drawn at any detail level

### Requirement: A cell's info tooltip lists its exit criteria below its policy

A cell header SHALL offer its info control when the cell has its own policy, its own exit
criteria, or both. The tooltip SHALL show **Policy** when an own policy exists and a new **Exit
criteria** section below it listing the cell's own criteria in order when it lists any; a
criteria-only cell SHALL show that section alone. Inherited criteria SHALL NOT add the control or
appear in this tooltip. It SHALL NOT change any card, count, placement, rollup or WIP.

#### Scenario: Policy and exit criteria

- **WHEN** a person opens the info tooltip of a cell with a policy and exit criteria
- **THEN** the policy reads first and the exit criteria appear in a new section below it

#### Scenario: Exit criteria without a policy

- **WHEN** a cell lists exit criteria but has no policy
- **THEN** its info control is offered and the tooltip shows the exit criteria section alone

#### Scenario: Neither policy nor criteria

- **WHEN** a cell has neither an own policy nor own exit criteria, including when it inherits criteria from a parent lane
- **THEN** no info control is drawn in its header

### Requirement: A refused exit-criteria move shows a visible notice

When a forward move is refused because the card's cell has unticked exit criteria, the app SHALL show
a visible notice naming the card (or bulk count) and the cell's remaining count, listing the unticked
criteria for one card. It SHALL dismiss itself after a timer and MAY be dismissed manually sooner.
It SHALL also close when the card is opened, its criterion is ticked, a move succeeds, or the board
or view changes. It SHALL NOT block the board or change any work.

#### Scenario: A single card is refused

- **WHEN** a person drags a card forward out of a cell whose exit criteria are unticked
- **THEN** the card stays in its cell and a visible amber notice names the card and the cell
- **AND** the notice lists the unticked criteria and offers manual dismissal
- **AND** the screen-reader announcement carries the same refusal

#### Scenario: Reviewing from the notice

- **WHEN** the notice is visible
- **THEN** it does not offer a button to open the card's drawer
- **AND** the card can still be opened from the board

#### Scenario: The notice clears

- **WHEN** the person dismisses it manually, its timer elapses, they tick a criterion on the card, open the card, move successfully, or change board or view
- **THEN** the notice is gone

#### Scenario: A bulk refusal

- **WHEN** a forward group move or board handoff is refused because one card's cell has unticked criteria
- **THEN** the notice says how many cards were not moved and names the cell and remaining count
- **AND** it does not offer a single card's drawer

### Requirement: An exit-criteria move previews its refusal while dragging

While a card or group is dragged forward over a destination leaving a cell with unticked exit
criteria, the preview SHALL refuse: the gap turns rose and a hint in front of the dragged card reads
**Exit criteria open** with the cell and remaining count. The target lane carries `data-drop-refusal`
and a no-drop cursor, and no card changes. Repositioning, a backward move or a fully ticked cell
SHALL keep the ordinary gap; releasing SHALL raise the move-blocked notice.

#### Scenario: Dragging over another cell with a criterion open

- **WHEN** a person drags a card in Backlog with one unticked exit criterion over Done
- **THEN** Done's would-be gap turns rose but carries no text hidden under the card
- **AND** a hint in front of the card reads `Exit criteria open` and `Backlog has 1 unticked exit criterion.`
- **AND** Done carries `data-drop-refusal` and a no-drop cursor while it is hovered
- **AND** releasing leaves the card in Backlog and raises the existing move-blocked notice

#### Scenario: Repositioning stays allowed

- **WHEN** the same card is dragged within Backlog, backwards to an earlier stage, or its last criterion is ticked before dragging
- **THEN** the destination shows the ordinary gap with no refusal marker or blocked hint

#### Scenario: A group carries a blocked card

- **WHEN** a selection contains a card whose cell has an unticked criterion and the destination would leave that cell forward
- **THEN** the whole group's drop preview is refused with the hint in front of the card

### Requirement: The lane info glyph stays easy to spot

Every lane's info control SHALL draw a 15px glyph at 2.25 stroke in a 24px hit target. It SHALL use its stage's offset ink — violet for Ideas/Backlog, amber for Explore, taupe for Ready to commit, slate for Committed/Not Started, indigo for In Progress and green for Done — including nested cells. An over-limit header in Discovery or Delivery shows it white, and a collapsed header uses slate. It SHALL show policy and exit criteria without changing work readings.

#### Scenario: An over-limit lane

- **WHEN** a Delivery lane is over its WIP limit and carries a policy or exit criteria
- **THEN** its info glyph is 15px and full white on the rose header
- **AND** its hit target is still at least 24px square

#### Scenario: An over-limit discovery lane

- **WHEN** a Discovery lane is over its WIP limit and carries a policy or exit criteria
- **THEN** its info glyph is 15px and full white on the rose header
- **AND** its hit target is still at least 24px square

#### Scenario: An ordinary lane

- **WHEN** any lane header shows its info control
- **THEN** the glyph is 15px with the same 2.25 stroke

#### Scenario: A stage-tinted lane

- **WHEN** info controls appear on Backlog, Ideas, Explore, Ready to commit, Committed, In Progress and Done columns
- **THEN** each icon takes its stage's offset ink — violet, amber, taupe, slate, indigo and green
- **AND** a nested cell in a stage uses the same offset ink as its stage

### Requirement: A selected external dependency card wears the connector mark

When an external dependency card is selected, its **linked** badge SHALL use the same connector
icon as an initiative card's connections badge rather than a separate link glyph. Deselecting SHALL
remove the badge; selection, connector strings and dependent highlighting SHALL stay unchanged.

#### Scenario: Selecting an external dependency card

- **WHEN** a person selects an external dependency card to show its connections
- **THEN** its **linked** badge shows the shared connector icon
- **AND** the badge shows no other glyph

#### Scenario: Clearing the selection

- **WHEN** the person clears that selection
- **THEN** the **linked** badge is gone and the connector string is cleared

### Requirement: A card's priority mark is legible at a glance

A card's priority SHALL be a bold chevron with a strong tone: Urgent rose, High amber, Medium sky
and Low slate, at the seventh step of its hue. At Full, Summary, the Mini hover layer and pip
previews the icon SHALL be 16px at stroke width 2.75; at Full and Summary it sits in a 20px white
square with a 1px border matching the header tint. Mini draws no mark. The mark keeps its
accessible name and title and changes no field, status, rollup, WIP or filter.

#### Scenario: A High card at Full or Summary

- **WHEN** a High-priority card is drawn at Full or Summary detail
- **THEN** its priority icon is 16px with a 2.75 stroke in the stronger amber tone
- **AND** it sits in a 20px square bordered by the header tint
- **AND** its accessible name reads `Priority: High`

#### Scenario: A priority card at Mini

- **WHEN** a priority card is drawn at Mini detail
- **THEN** its tile draws no priority mark
- **AND** its hover reading shows the 16px priority mark

#### Scenario: Every priority has a stronger tone

- **WHEN** cards carry Urgent, Medium and Low priority
- **THEN** their marks use the 700-step rose, sky and slate tones respectively

### Requirement: Exit-criteria ticks are kept in the card's history

Ticking or unticking a cell's exit criterion SHALL append an entry to the card's history with the
author and time, of kind `edited`, reading `Ticked exit criterion “<text>”` or
`Unticked exit criterion “<text>”`; a criterion no lane lists any more SHALL read without its text.
Unknown criteria, archived cards and the 500-tick ceiling SHALL append nothing. The entry SHALL
survive sync and reload, appear in Flow & History, and change no status, rollup, WIP or filters.

#### Scenario: Ticking a criterion

- **WHEN** a person ticks “Ready for review” on the card's checklist or in its drawer
- **THEN** the card's history gets an `edited` entry reading `Ticked exit criterion “Ready for review”`
- **AND** Flow & History shows the tick with the person and time

#### Scenario: Unticking a criterion

- **WHEN** a person unticks “Reviewed” while its lane still lists it
- **THEN** the card's history gets an `edited` entry reading `Unticked exit criterion “Reviewed”`

#### Scenario: An orphaned tick

- **WHEN** a person unticks a criterion no lane lists any more
- **THEN** the history entry reads `Unticked exit criterion`, without inventing a name

#### Scenario: A refused no-op

- **WHEN** a person or caller ticks an unknown criterion, a card is archived, or the 500-tick ceiling is reached
- **THEN** no history entry is written

#### Scenario: The entry reaches the server

- **WHEN** the card with the tick entry syncs to the instance
- **THEN** its item-log page returns the same entry with its author and time

### Requirement: A team board may name its initiatives flow

On a team board, **Edit layout** SHALL let a person rename the initiatives flow in the header's
single name/colour/icon control, like a cards flow. The name SHALL be saved with the board design, survive a reload and label the
initiatives band and its controls. A program or portfolio board SHALL keep the standard heading
and SHALL NOT offer the rename control. Renaming SHALL NOT change the four typed sections, the
cells, placements, rollups or history; an empty name SHALL be refused.

#### Scenario: Naming the initiatives flow

- **WHEN** a person on a team board opens **Edit layout**, changes the header control's Name from
  **Initiatives workflow** to **Outcomes** and saves
- **THEN** the band reads **Outcomes** after saving and after a reload
- **AND** its four typed sections and the initiatives in them are unchanged

#### Scenario: Leaving edit mode

- **WHEN** a person has left **Edit layout**
- **THEN** the initiatives flow's name is plain heading text, not an edit control

#### Scenario: A coordination board

- **WHEN** a person opens a program board's initiatives flow
- **THEN** it keeps the standard **Initiatives workflow** heading and offers no rename control

### Requirement: A workflow carries a colour and optional icon

Every board flow SHALL have a mark colour and MAY carry one curated icon, editable in **Edit layout**. Choosing SHALL update the mark and save with the design without changing its name, columns, placements, rollups, WIP, filters or metrics. Without a custom icon a cards flow SHALL draw the default Card check-square glyph and an initiatives flow the default Launch rocket glyph, in its colour; unknown values fall back. No workflow header SHALL draw a dot.

#### Scenario: Choosing a workflow mark

- **WHEN** a person in **Edit layout** opens the workflow mark's appearance popup, chooses Rose and the Bug icon, and saves
- **THEN** the workflow header shows the bug in rose, before and after a reload
- **AND** the workflow's columns and work are unchanged

#### Scenario: No icon

- **WHEN** a workflow carries no custom icon
- **THEN** a cards flow's header draws the Card check-square glyph in its mark colour
- **AND** an initiatives flow's header draws the Launch rocket glyph in its mark colour

#### Scenario: Returning to the default mark

- **WHEN** a person chooses Default icon for a workflow
- **THEN** its header returns to the workflow's default glyph in its mark colour

### Requirement: Edit layout edits a workflow's appearance from its mark

In **Edit layout** an editable flow's mark and name SHALL be one control opening a popup with Name, the eighteen colour presets, **Default icon**, every curated glyph, and **Done**. No separate rename, colour or icon control sits beside it. Colours and icons apply at once; Name commits on Enter or blur; Done, Escape, an outside press, or an outside scroll or resize closes it and returns focus. Wheel/scrollbar movement inside keeps it open. Fixed-name bands and the boundary use only their mark.

#### Scenario: The mark is the one appearance trigger

- **WHEN** a person enters **Edit layout** on a board with editable flows
- **THEN** each flow's mark and name are one button that opens its appearance popup
- **AND** no separate rename, colour or icon control sits beside it

#### Scenario: Choosing both in one visit

- **WHEN** a person opens the Cards control and chooses Rose and the Bug icon
- **THEN** the mark updates its colour and icon in place
- **AND** the popup stays open until Escape closes it and returns focus to the control

#### Scenario: Editing the name in the same control

- **WHEN** a person opens the Initiatives workflow control, fills Name with Outcomes and presses Enter
- **THEN** the heading reads Outcomes while the popup stays open
- **AND** Escape closes it and returns focus to the control

#### Scenario: A fixed-name band

- **WHEN** a person enters **Edit layout** on a program board or linked band
- **THEN** pressing the mark opens colour and icon choices with no Name field

#### Scenario: Finishing with Done

- **WHEN** a person presses Done in the Cards control popup
- **THEN** the popup closes and focus returns to the control

#### Scenario: Scrolling inside the fitted popup

- **WHEN** a person wheels over the Cards popup, or scrolls it in a short window
- **THEN** the popup stays open
- **AND** at desktop heights its full Name, Colour and Icon content fits without a scrollbar

#### Scenario: The boundary stays fixed

- **WHEN** a person enters **Edit layout**
- **THEN** the boundary workflow's fixed mark is not an appearance trigger

### Requirement: Edit layout makes a workflow's mark and name visibly editable

In **Edit layout** an editable board flow's mark and name SHALL form one control showing a persistent edit affordance — a single dashed indigo outline, a soft tint and one pencil cue — without waiting for hover. Hover or focus SHALL deepen the outline and tint. Read mode, fixed-name bands and the boundary workflow SHALL show no edit affordance or pencil cue.

#### Scenario: The cues are visible at rest

- **WHEN** a person enters **Edit layout** on a board with editable flows
- **THEN** each flow's mark and name sit inside one dashed indigo outlined control with a soft tint and pencil cue before any hover
- **AND** pressing it opens the name, colour and icon popup

#### Scenario: Hover and focus deepen the cue

- **WHEN** a person hovers or focuses a workflow's editable control in Edit layout
- **THEN** its outline and tint deepen while the pencil cue stays visible

#### Scenario: No cues outside Edit layout

- **WHEN** a person saves or cancels Edit layout
- **THEN** workflow marks and names show no edit outlines or pencil cues
- **AND** fixed-name bands and the boundary workflow show no edit control or trigger

### Requirement: The external-dependencies workflow wears a distinct header

The **Dependencies from other boards** workflow header SHALL wear its own warm amber background
and border, distinct from every board flow header's neutral shelf, in both themes. It SHALL keep
its heading, fold control, sticky shelf and **Not filtered** badge. The surface SHALL change no
placement, count, filter, rollup or metric.

#### Scenario: The boundary header reads apart

- **WHEN** a board renders its cards flow and the **Dependencies from other boards** workflow
- **THEN** the boundary header's background is amber and differs from the cards flow header's
  background
- **AND** its heading and fold control still work

#### Scenario: The workflow is still a lens

- **WHEN** the boundary header is drawn in the dark theme
- **THEN** it keeps a warm, distinct ground and readable heading
- **AND** the external workflow remains read-only and changes no board counts

### Requirement: The external-dependencies workflow carries a fixed dependency mark

The **Dependencies from other boards** workflow header SHALL show a fixed chain-link mark in amber
instead of a customizable board flow's coloured icon. The mark SHALL NOT be customizable:
no appearance trigger SHALL be offered for this workflow, in or out of **Edit layout**, and its
mark SHALL NOT be read from a workspace flow. It SHALL change no placement, count, filter, rollup or
metric.

#### Scenario: A fixed dependency mark

- **WHEN** a board renders the **Dependencies from other boards** workflow
- **THEN** its header shows a chain-link glyph rather than a board flow's icon
- **AND** the glyph carries no board-flow colour or curated icon setting

#### Scenario: Not customizable in Edit layout

- **WHEN** a person enters **Edit layout**
- **THEN** board flow headers open appearance from their own mark
- **AND** the boundary header offers no appearance trigger and keeps its fixed mark

### Requirement: A workflow header mark is sized to lead its title

Every workflow header SHALL draw its mark in a 20px slot. A board flow's glyph SHALL draw at 16px with a 2.35 stroke, and the boundary workflow's chain-link glyph at 15px with the same stroke. The mark SHALL keep its colour and alignment with the title and fold control, and SHALL NOT change header height, counts or behaviour.

#### Scenario: A board flow header

- **WHEN** a board renders its flow headers
- **THEN** each mark's slot is 20px and its glyph is 16px with a 2.35 stroke
- **AND** the boundary mark's glyph is 15px with a 2.35 stroke in the same 20px slot
- **AND** the header keeps its height and alignment

#### Scenario: A workflow mark at another size

- **WHEN** a workflow mark is drawn outside a board header, such as in the link picker
- **THEN** its glyph keeps the same colour and heavier stroke

### Requirement: Templates preserve a workflow's mark

A template SHALL keep each flow's colour and icon, and a board made from it SHALL carry the same
mark.

#### Scenario: A template

- **WHEN** a team saves a board with a coloured, icon-bearing workflow as a template and makes a
  board from it
- **THEN** the new board's workflow carries the same colour and icon

### Requirement: Vocabulary colours choose from the named preset palette

Workflow marks, card types, initiative categories and tags SHALL choose their colour from one shared
picker of eighteen named presets: Sky, Violet, Rose, Amber, Emerald, Slate, Indigo, Teal, Pink,
Lime, Orange, Cyan, Red, Yellow, Green, Blue, Purple and Fuchsia. Each swatch SHALL carry its
name for assistive technology. A new entry SHALL start from the first preset the vocabulary is not
using. Choosing a preset SHALL change only that mark or label colour.

#### Scenario: A workflow header picks a new preset

- **WHEN** a person opens a workflow mark's combined appearance popup in Edit layout
- **THEN** its colour section offers all eighteen named swatches, including Red, Blue and Purple
- **AND** choosing Blue updates the workflow mark and saves with the design

#### Scenario: Card types, categories and tags share the picker

- **WHEN** a person opens the combined appearance popup for a card type, an initiative category or a tag
- **THEN** its colour section offers the same eighteen named swatches
- **AND** the chosen colour applies where that vocabulary entry is read

#### Scenario: A new entry starts from an unused preset

- **WHEN** the vocabulary uses some presets and a new type or category is started
- **THEN** its opening colour is the first unused preset, or a fresh hue once all eighteen are used

### Requirement: Descriptions tag teammates and reference cards inline

A description SHALL tag a teammate from an `@` picker and reference a card from a `#` picker. Each choice SHALL insert an inline chip backed by the target's stable id, showing its current name or title. A card chip SHALL draw a small card mark, the title and a badge for the target's current derived status, never storing status on the reference. It SHALL open its card; a deleted target keeps its saved label without a badge, and an archived target stays readable.

#### Scenario: Tagging a teammate in a description

- **WHEN** a person types `@` in a card description and chooses a teammate
- **THEN** an inline chip with that teammate’s current name is inserted
- **AND** reopening the card shows the chip again

#### Scenario: Referencing a card from a description

- **WHEN** a person types `#` in a card description and chooses another card
- **THEN** an inline chip shows a small card mark, that card’s title and a status badge for its current derived status
- **AND** clicking the chip opens the referenced card, including from another board

#### Scenario: Renaming or deleting the target

- **WHEN** a referenced card is renamed
- **THEN** the chip shows its new title and current status badge without editing the description
- **AND** when the target is deleted the chip falls back to the saved label and draws no status badge

#### Scenario: Status follows the referenced card

- **WHEN** the referenced card moves to another stage or its initiative rollup changes
- **THEN** the chip’s status badge shows the new current status
- **AND** no status is written into the description markdown

#### Scenario: The heading shortcut still works

- **WHEN** a person starts a line with `# `
- **THEN** the line becomes a heading rather than opening the card picker

### Requirement: Card references appear in Card mentions

A card’s Relationships face SHALL show **Card mentions** with **Mentions** for cards referenced by
its description and **Mentioned by** for cards whose descriptions reference it. Backlinks SHALL name
the source card, show the matching sentence as context, open the source card, and resolve from the
descriptions themselves without copied link records. References SHALL NOT affect status, rollup,
dependencies, WIP, blocking or flow metrics.

#### Scenario: A reference is read from both cards

- **WHEN** one card’s description references another card with `#`
- **THEN** the source card’s Mentions lists the target
- **AND** the target card’s Mentioned by lists the source card with the sentence as context

#### Scenario: Removing the reference removes the backlink

- **WHEN** the reference is removed from the description
- **THEN** neither card lists the reference

### Requirement: Description teammate tags appear in My work

A teammate tagged with `@` in a card description SHALL appear under **Mentions** in their **My
work** with the description as its source. Opening that row SHALL open the card on Overview;
dismissing it SHALL hide it for that person in that browser without editing the description.
Comment mentions SHALL keep their existing behaviour.

#### Scenario: A description tag reaches My work

- **WHEN** a card description tags a teammate
- **THEN** that person’s My work lists the card under Mentions as a description mention
- **AND** clicking it opens the card’s Overview rather than Comments

### Requirement: The card picker opens on # and offers active cards only

Typing `#` in a description SHALL open the card picker immediately, even before a query. With an
empty query it SHALL offer only active cards placed on the board in view, other than the card being
edited; once a non-whitespace query is typed it SHALL search every active matching card in the
workspace by title, never archived cards. Escape SHALL close the picker without changing the text or
drawer, `# ` still starts a heading, and a later-archived reference stays readable.

#### Scenario: Picker opens and filters

- **WHEN** a person types `#` in a description on a board
- **THEN** the picker opens at once with active cards placed on that board
- **AND** archived cards, cards on other boards and the card being edited are not shown
- **AND** typing text searches every matching active card across the workspace, while archived cards stay out

#### Scenario: Archived card is not offered

- **WHEN** a person searches the card picker for an archived card
- **THEN** that card is not an option

#### Scenario: Escape leaves the typed text

- **WHEN** a person presses Escape with the picker open
- **THEN** only the picker closes
- **AND** the text already typed stays in the description

#### Scenario: Existing reference to an archived card

- **WHEN** a referenced card is archived after the reference was written
- **THEN** the description chip remains readable

### Requirement: A new description tag reaches the notification layer

A teammate newly tagged with `@` in a card description SHALL emit one `item.mentioned` event
naming that teammate, available to webhooks, the inbox for watchers and the email digest. Saving
the same description again SHALL NOT notify again; removing and re-adding a tag SHALL. Description
card references searched or listed through the API SHALL resolve current target titles, never ids.

#### Scenario: One tag, one mention event

- **WHEN** a description gains a tag for a teammate who was not tagged there before
- **THEN** one `item.mentioned` event names that teammate
- **AND** saving the same description again emits no second mention

#### Scenario: A description tag reaches the digest

- **WHEN** the digest period includes a new description tag naming the reader
- **THEN** the message lists it under “You were mentioned” as a description mention

#### Scenario: API search reads the current target title

- **WHEN** a referenced card is renamed and another card’s description is searched or listed
- **THEN** the source card matches the new title and shows no stored id

### Requirement: The multi-select bar triages priority, tags and target dates

The bulk bar SHALL set or clear priority, add a tag defined on the board or clear every tag, and
set or clear target start and end dates for every selected item. It SHALL ignore a tag from another
board, avoid duplicate tags, and leave status, rollup, WIP, dependencies and metrics unchanged.

#### Scenario: Triaging a selection

- **WHEN** a person selects two cards and sets High priority, a board tag and target dates in the bulk bar
- **THEN** both cards carry High priority, that tag and those dates
- **AND** their status, rollup and WIP are unchanged

#### Scenario: A tag from another board

- **WHEN** the bulk action is given a tag id the current board does not define
- **THEN** no item changes

#### Scenario: Clearing triage fields

- **WHEN** a person clears priority, tags or a target date on a selection
- **THEN** the field is absent on every selected item

### Requirement: Bulk triage choices carry their visual cues

The multi-select bar's Type, Priority, Tags and Target-date controls SHALL carry the same icons,
colours or badges as the cards: type colour and icon, priority chevron and tone badge, tag colour
and icon, and calendar cues for target dates. Type, Priority and Tags menus SHALL open above the
bottom bar when there is more room above, summarise a shared value on the trigger, and close on
Escape without clearing the selection.

#### Scenario: Reading the bulk triage menu

- **WHEN** a person opens Priority or Tags in the bulk bar
- **THEN** each option shows its priority chevron/tone or tag colour/icon
- **AND** choosing one updates the trigger with the shared value

#### Scenario: Closing a bulk menu

- **WHEN** a person presses Escape with a bulk triage menu open
- **THEN** the menu closes and the card selection stays active

#### Scenario: The handheld selection sheet

- **WHEN** the actions sheet opens on a handheld screen
- **THEN** the triage controls keep their cues and fit the sheet

### Requirement: Shift-clicking a criterion selects its card

Shift-clicking an exit-criteria row on a Full card SHALL start or extend the card's
multi-selection and SHALL NOT change the criterion. A plain click SHALL still tick or untick the
criterion without opening or dragging the card.

#### Scenario: Shift-click on a criterion row

- **WHEN** a person shift-clicks an unticked criterion on a Full card
- **THEN** the card joins the multi-selection and the criterion stays unticked
- **AND** the card drawer does not open

#### Scenario: Plain click still ticks

- **WHEN** a person clicks the criterion without Shift
- **THEN** the criterion toggles and the card is not selected

### Requirement: The bulk bar groups its actions

The multi-select bar SHALL present its selection count and **Clear selection** in a header row and
group its actions into labelled **Move**, **Triage**, **Organize** and **File** sections. The
handheld selection sheet SHALL use the same groups, and triage menus SHALL render above the fixed
bar without clipping while keeping Escape and outside-press dismissal. The **File** group SHALL
include **Delete** for every selection, confirmed permanently.

#### Scenario: Reading the bulk bar at a glance

- **WHEN** a person selects several cards on a wide screen
- **THEN** Move, Triage, Organize and File are separate labelled groups
- **AND** selection count and Clear selection sit above them
- **AND** File offers Delete

#### Scenario: Using a triage menu

- **WHEN** a person opens a Triage menu near the bottom of the screen
- **THEN** the menu appears above the bar, whole and clickable

#### Scenario: The handheld sheet

- **WHEN** the actions sheet opens on a handheld screen
- **THEN** the same four groups organise its controls

### Requirement: Bulk triage sets a due date

The multi-select bar SHALL set or clear a due date for every selected item from its Triage group.
The date SHALL be one `YYYY-MM-DD` day; a malformed value SHALL be refused. Setting or clearing
SHALL change only the promised day and leave status, rollup, WIP, dependencies and metrics untouched.

#### Scenario: Setting a due date on a selection

- **WHEN** a person enters a due date in the Triage group for two selected cards
- **THEN** both cards carry that due date
- **AND** clearing the field removes it from both

#### Scenario: A malformed due date

- **WHEN** a caller supplies something other than a `YYYY-MM-DD` day
- **THEN** nothing changes

### Requirement: Agent writes record board activity

Card writes performed through an API token SHALL record the token's name as `via` on the card's
history entry and SHALL write a board-activity event for every board the card is placed on, with
the token owner as actor and the token name as `via`. Creation, updates, moves, promotion,
dependencies, parents, objective mapping and notes SHALL be covered.

#### Scenario: Agent updates a card

- **WHEN** a token named "OpenCode" updates a card on a board
- **THEN** the card's history records the change with the owner and `via "OpenCode"`
- **AND** the board's Activity drawer shows a `card.updated` event with the owner and token name

#### Scenario: Opening Board Activity after an agent write

- **WHEN** an agent creates or changes a card through the API while no browser is open
- **THEN** opening the board's Activity drawer reads the recorded event with the agent's token attribution

### Requirement: History and activity show people and agent marks

Card History and Board Activity SHALL show an authored entry's author photo. When an entry carries
`via`, it SHALL show the token name with a provider mark for a recognised agent provider or a
generic agent mark for an unrecognised name.

#### Scenario: Reading history attribution

- **WHEN** a person opens Flow & History for a card with an authored entry
- **THEN** the entry shows the author's profile photo
- **AND** an entry made through a token shows the token name with the provider's mark, or a generic agent mark for an unknown name

### Requirement: Selecting an external dependency does not dim the board

Selecting an external dependency card SHALL highlight its dependent cards and draw their connector
strings without dimming unrelated cards. Clearing the selection SHALL clear the highlight and
strings. Dimming for an active card pick SHALL remain unchanged.

#### Scenario: Selecting a boundary card

- **WHEN** a person selects an external dependency card
- **THEN** its dependent cards are highlighted and the connector strings are drawn
- **AND** unrelated cards on the board are not dimmed

#### Scenario: Clearing a boundary selection

- **WHEN** the person clears the selection
- **THEN** the highlight and connector strings are removed
- **AND** no cards are left dimmed

### Requirement: Progress bars and the Cumulative Flow diagram share the unified stage palette

An initiative's stacked stage progress bar and the Flow view's **Cumulative Flow** diagram SHALL use
the unified six-stage palette in both themes: Done green, In Progress indigo and Committed slate,
with legacy Backlog as Ideas violet and Not Started as Committed slate. Progress segments SHALL use
the lighter Stitch segment tones while columns keep their deeper accents. The bar SHALL keep its
Done → In Progress → Not Started → Backlog order, counts, labels and accessible text.

#### Scenario: Progress bar segments match the cumulative flow legend

- **WHEN** an initiative has leaves in all four stages and its progress bar is drawn
- **THEN** each segment's colour equals the same stage's band in the Cumulative Flow diagram
- **AND** each segment uses the same stage family in its lighter segment tone: green for Done,
  indigo for In Progress, slate for Committed and violet for legacy Backlog
- **AND** the neutral track, gridlines and axis use the themed chart furniture tokens
- **AND** the bar's segment order and accessible counts are unchanged

#### Scenario: Other stage marks keep their hue coding

- **WHEN** a person reads the initiative card's pips, the drawer Flow split, the Strategy map's
  objective progress or the dashboard chart marks
- **THEN** those marks use the same unified six-stage segment tones as the board
- **AND** board columns, stage chips and the Timeline legend keep their six-family column accents

### Requirement: Stage columns use six distinct colour families

The six top-level stage columns SHALL use distinct colour families across both boards: Ideas
plum/violet, Explore amber, Ready to commit warm taupe, Committed slate, In Progress indigo and
Done green; Backlog aliases Ideas and Not Started aliases Committed. Columns, chips, Timeline,
progress bars, pips and chart marks SHALL keep that family in both themes, with none shared
across Discovery and Delivery.

#### Scenario: The six stage columns

- **WHEN** a team board shows its Discovery and Delivery columns
- **THEN** Ideas, Explore, Ready to commit, Committed, In Progress and Done use six different colour families in the light theme
- **AND** the dark theme preserves each stage's hue and contrast

#### Scenario: Stage marks agree

- **WHEN** a stage appears on a column, a stage chip, the Timeline legend, a progress bar or a pip
- **THEN** each uses the same six-family palette
- **AND** progress uses the lighter segment tone of its column's family, with Delivery progress
  Committed slate → In Progress indigo → Done green and Discovery violet/amber/taupe
- **AND** no family is shared across Discovery and Delivery

#### Scenario: A status signal is not a stage hue

- **WHEN** a card is blocked or a column is over its WIP limit
- **THEN** its status treatment uses the reserved rose language and does not repaint the stage family
- **AND** amber warning pills and emerald success/health readings stay separate from stage fills

### Requirement: An initiative's connections badge leaves the drawer closed

An initiative card's hierarchy and connections badge SHALL scope the Connections lens to that
initiative without opening the side drawer. Pressing the same badge again SHALL clear that scope
and still leave the drawer closed. A regular card's waiting-on dependency badge SHALL keep opening
the drawer on **Relationships** with the same scoped lens.

#### Scenario: Pressing an initiative's hierarchy badge

- **WHEN** a person presses the hierarchy and connections badge on an initiative card
- **THEN** the Connections lens shows only that initiative's hierarchy and dependency strings
- **AND** the badge is pressed and the side drawer stays closed

#### Scenario: Pressing it again

- **WHEN** the person presses that initiative's badge again
- **THEN** the scoped strings disappear and the badge is no longer pressed
- **AND** the side drawer stays closed

#### Scenario: A card that waits on work

- **WHEN** a person presses the waiting-on badge on a non-initiative card
- **THEN** the card drawer opens on Relationships with its scoped connections

### Requirement: Summary initiative cards omit the item-count line

At **Summary** detail an initiative card SHALL show its progress bar and percentage and SHALL NOT
show a text line counting the items below it. The title SHALL share its row with the top-right
marks, and the percentage SHALL sit beside the progress bar, so the face has no empty header row
and no separate percentage row. The progress bar SHALL keep its accessible counts, and the
drawer's hierarchy reading SHALL keep percentage, done-of-total and stage counts without an
item-count line.

#### Scenario: An initiative card at Summary

- **WHEN** a person switches the board to Summary
- **THEN** the initiative shows its progress bar and percentage without an “N items below” line
- **AND** its title shares a row with the top-right marks and the percentage sits beside the bar
- **AND** the card stays compact rather than leaving blank rows above and beside the reading

#### Scenario: The drawer's hierarchy reading

- **WHEN** the person opens that initiative's Relationships tab
- **THEN** the hierarchy reading still shows the percentage, done-of-total and stage counts
- **AND** it draws no separate “N items below it” line

### Requirement: Board actions live in the board's secondary bar

On a wide window, **New card**, **New initiative** and a **Board** menu holding **Edit layout** then **Board settings** SHALL sit in the board's secondary bar, not the top bar; **Save** and **Cancel** replace the Board menu there during **Edit layout**. Create buttons SHALL keep visible words, with permissions and disabled states unchanged. A short-wide window SHALL keep the actions in its one-row secondary bar; a phone SHALL keep its top-bar **New** and **More**.

#### Scenario: A board on a wide window

- **WHEN** a person opens a team board on a wide window
- **THEN** the top bar has no **Card**, **Initiative**, **Edit layout** or **Board settings** button
- **AND** the secondary bar shows New card, New initiative and a Board menu with **Edit layout** before **Board settings**

#### Scenario: Editing a layout

- **WHEN** the person enters **Edit layout**
- **THEN** **Save** and **Cancel** appear in the secondary bar in place of the Board menu and **Save** starts disabled
- **AND** the top bar carries no **Save** or **Cancel** button

#### Scenario: Boards that make only some work

- **WHEN** a person opens a portfolio or a program board
- **THEN** the secondary bar offers only the actions that board permits
- **AND** a Viewer sees no create or design actions

#### Scenario: A short-wide window

- **WHEN** the window is wide but too short for the ordinary desktop row
- **THEN** the one-row secondary bar still carries the board actions

#### Scenario: A phone

- **WHEN** a person opens the board on a phone
- **THEN** the top bar keeps **New** and **More**
- **AND** **More** keeps **Board settings** and **Edit board**

### Requirement: The board secondary bar never wraps

The board's secondary bar SHALL stay on one row when a side drawer or a narrow board reduces its
width. When full controls do not fit, a board with a **Detail** dial SHALL show it as the compact
named button and fall back reading and design controls to icons with their tooltips and accessible
names. Create buttons SHALL keep their words, and every action SHALL remain in the bar and
reachable. Program, portfolio and short-wide bars SHALL follow the same one-row rule.

#### Scenario: Opening the card drawer

- **WHEN** a person opens a card on a wide board and the drawer narrows the board
- **THEN** the secondary bar keeps the same single-row height
- **AND** its controls stay on one line without wrapping

#### Scenario: A narrower board

- **WHEN** the board is too narrow for the full labelled controls
- **THEN** Detail becomes its compact button and the reading and design controls show icons
- **AND** each icon keeps the tooltip and accessible name of its action
- **AND** New card and New initiative still show their words

#### Scenario: A program or portfolio bar

- **WHEN** a drawer narrows a program or portfolio board
- **THEN** its secondary bar also stays on one row with the actions that board permits
- **AND** the portfolio bar draws no Detail control

### Requirement: The compact Detail button opens an anchored menu on wide windows

When the secondary bar shows the compact **Detail** button on a wide window, pressing it SHALL open
a small menu anchored to the button with the four levels, their hints and a tick on the current
level. It SHALL NOT render as a full-width phone sheet. Choosing a level SHALL change the reading
and close the menu. On a phone the **Detail** button SHALL keep opening the detail sheet.

#### Scenario: Opening Detail on a wide board

- **WHEN** a person presses the compact **Detail** button on a wide window
- **THEN** a small anchored menu opens beside the button, not a full-width sheet
- **AND** it lists Mini, Compact, Summary and Full with the current one ticked

#### Scenario: Choosing a level from the menu

- **WHEN** the person chooses Summary from that menu
- **THEN** the board is drawn at Summary and the button names Summary
- **AND** the menu closes

#### Scenario: A phone

- **WHEN** the person opens Detail on a phone
- **THEN** the detail sheet opens as before

### Requirement: Finished work is never archived automatically

Finished work SHALL stay on its board until a person files it. No timer, workspace opening,
workspace setting, stored age or product constant SHALL archive, cancel or discard an item on its
own. `resolvedAt` SHALL still record when a card entered a Done stage and clear when it leaves,
but elapsed time alone SHALL NOT move any item into the Archive.

#### Scenario: Finished work stays live

- **WHEN** a card has been in Done for more than a week and the workspace opens
- **THEN** the card is still live in Done and is not in the Archive

#### Scenario: No age setting

- **WHEN** a person reads the Archive view or Board settings
- **THEN** there is no auto-archive age or setting to change

### Requirement: A Done column archives its finished cards

Each delivery cards flow’s top-level Done column header SHALL offer an **Archive done** action in
read mode when that column contains live cards. Activating it SHALL ask for confirmation naming the
number of cards and file the live cards placed in that column subtree (including split and folded
cells) on that flow only. The cards SHALL be archived, not deleted, and SHALL remain restorable
from the Archive. A folded Done column’s strip SHALL carry the same action.

#### Scenario: Archiving a Done column

- **WHEN** a person activates **Archive done** on a cards flow’s Done column with three live cards
- **THEN** the confirmation names three cards
- **AND** confirming archives those three cards, leaving the Done column empty
- **AND** the Archive lists each card as Completed and can restore it

#### Scenario: Scoped to one workflow

- **WHEN** a board has two cards flows and both have live cards in Done
- **THEN** archiving Done in one flow files only that flow’s cards
- **AND** the other flow’s Done cards stay in place

#### Scenario: Split and folded cells are included

- **WHEN** Done is split into cells, or one of its cells is folded
- **THEN** the header action files every live card in the column subtree
- **AND** a folded Done column keeps the archive action on its strip

#### Scenario: Individual filing remains

- **WHEN** a person archives, cancels or discards one item from its own menu
- **THEN** the item leaves the board as before

### Requirement: The Done archive action appears only where it applies

The Done column archive action SHALL be absent in Edit layout, for an archived board, for a person
without write permission, when the column has no live cards, and on the discovery and initiatives
flows. It SHALL NOT be added to the board’s secondary bar or handheld Board actions sheet.

#### Scenario: No action where it does not apply

- **WHEN** the column has no live cards, the board is archived, the person cannot write, the board
  is in Edit layout, or the flow is discovery or initiatives
- **THEN** no Done archive action is offered

#### Scenario: No board-wide action

- **WHEN** a person reads the board’s secondary bar or opens the handheld Board actions sheet
- **THEN** neither offers an **Archive done** control

### Requirement: The wide card menu has no Select command

On a wide window the card context menu SHALL NOT offer **Select**. Shift-click SHALL remain the
gesture that starts a card multi-selection, and the touch menu sheet SHALL keep **Select** because
a finger has no Shift. The menu SHALL otherwise keep its actions unchanged, and the bulk actions
for an active selection SHALL stay the same.

#### Scenario: Opening the wide card menu

- **WHEN** a person opens a card's context menu on a wide window
- **THEN** the menu does not list Select
- **AND** Shift-clicking the card starts a selection and shows the bulk bar

#### Scenario: The touch menu sheet keeps Select

- **WHEN** a person opens a card's menu sheet on a phone
- **THEN** the sheet offers Select and choosing it starts a selection with that card

### Requirement: A vocabulary mark draws its icon in colour or its dot, never both

A card type, initiative category or tag shown with a colour mark beside its name SHALL draw one
mark, never both an icon and a dot, wherever listed or chosen: settings, menus, pickers, filters
and summaries. A card type or initiative category SHALL draw its chosen icon or category default
when absent or unknown; a tag SHALL draw its chosen icon or colour dot. **None** SHALL be bare in
priority and type menus, including the drawer Type control, and keeps a dash where a type is listed
elsewhere.

#### Scenario: A card type with an icon

- **WHEN** the Bug card type carries its bug icon and rose colour
- **THEN** Board settings and the type menus show the rose bug icon with no colour dot beside it

#### Scenario: A tag with an icon

- **WHEN** the security tag carries its shield icon and rose colour
- **THEN** the tag picker, filter list and bulk tag menu show the rose shield with no colour dot
  beside it

#### Scenario: A card type without a custom icon

- **WHEN** a card type's icon is cleared or unknown
- **THEN** its list row and pickers show the Card check-square glyph in its colour
- **AND** no colour dot is drawn beside it

#### Scenario: An entry without an icon

- **WHEN** a tag's icon is cleared or unknown
- **THEN** its list row and pickers show its colour dot alone with no icon

#### Scenario: An initiative category without an icon

- **WHEN** an initiative category carries a colour and no custom icon
- **THEN** its menu row shows the Launch rocket glyph in its colour and no dot

#### Scenario: None in a priority or type menu

- **WHEN** a person opens a Priority or Type dropdown menu, including in the drawer, card menu or bulk triage bar
- **THEN** its None option is bare, with no icon, dash or dot
- **AND** choosing None shows plain None, with only its selected check mark when applicable

### Requirement: The Due field has no separate clear button

An item's **Due** field in the card drawer SHALL show the date input and its overdue reading
without a separate X clear button beside the input. Clearing the date SHALL use the date picker's
**Clear date** control.

#### Scenario: Opening a card with a due date

- **WHEN** a person opens a card that carries a due date
- **THEN** the **Due** field shows the date and, when applicable, the overdue chip
- **AND** it offers no separate X clear button

### Requirement: The Filters control carries no count badge

The board's **Filters** control SHALL show its icon, label and drawer-open state. It SHALL NOT
show a count of active filter categories and its accessible name SHALL be **Filters** whether or
not a filter is active. The drawer's active-filter bar and the closed-drawer floating notice SHALL
carry the card counts.

#### Scenario: A filter is active

- **WHEN** any card filter is active on a wide or handheld board
- **THEN** the Filters button still reads Filters with no number badge
- **AND** its accessible name is Filters

### Requirement: Filter-dimmed cards are context only

Cards left in their lanes by a filter's **Dim** mode SHALL be context only: visible at reduced
emphasis, but unable to open, be selected, drag, take keyboard focus, open a context menu, show a
hover preview, follow an external link or tick exit criteria while the filter is active. Clearing
the filter or changing it so they match SHALL restore interaction; **Hide** still removes them.

#### Scenario: A dimmed card does not respond

- **WHEN** a person clicks, shift-clicks, right-clicks, focuses or drags a filter-dimmed card
- **THEN** no drawer opens, no selection or card menu appears, and the card does not move
- **AND** its exit criteria cannot be ticked

#### Scenario: Clearing restores the card

- **WHEN** the filter is cleared or the card matches the active filter
- **THEN** the card regains its normal interaction and can be opened and selected

### Requirement: Card titles lead the card face

At **Full** detail a card's title SHALL use the title type step (15 px, 16 px on a phone), on cards
and initiative cards alike. At **Summary**, **Compact** and the **Mini** hover layer the title SHALL
use body scale (13 px, 15 px on a phone). The title SHALL remain the largest text on the card face,
and existing wrapping and truncation rules SHALL stay unchanged.

#### Scenario: A Full card

- **WHEN** a board is drawn at Full detail
- **THEN** the card title's font size is 15 px on a wide window
- **AND** the header strip's type label remains smaller than the title

#### Scenario: Summary and Compact

- **WHEN** the board is drawn at Summary or Compact detail
- **THEN** the card title's font size is 13 px

### Requirement: Columns share the row by side-by-side leaf width

At Compact, Summary and Full, a top-level column's share SHALL count only leaf columns side by
side: a columns split sums its parts, a rows split takes its widest row. Compact, Summary and Full
SHALL share one 280 px leaf floor so detail changes never reflow columns; Mini keeps 112 px. A
nested split SHALL share by its own side-by-side leaves, gaps and border, without clipping.
Columns fill 100% of the board when floors fit; otherwise the flow scrolls sideways.

#### Scenario: In Progress split into rows

- **WHEN** In Progress holds a three-column Dev row above a two-column Test row on a wide window
- **THEN** In Progress takes three leaf shares of the row, not five
- **AND** the columns fill the window instead of overflowing it
- **AND** In Progress is about three Backlog widths, not five

#### Scenario: Full cards keep their reading width

- **WHEN** a board is drawn at Full on a window too narrow for every leaf's floor
- **THEN** every leaf column keeps at least its 280 px shared floor
- **AND** Compact and Summary keep the same 280 px floor

#### Scenario: Changing detail keeps column widths

- **WHEN** a person switches a board between Full, Summary and Compact
- **THEN** the cards and initiatives columns keep their widths
- **AND** Mini keeps its smaller tile floor

#### Scenario: A nested split inside a column

- **WHEN** a top-level column is split into cells and one of those cells is itself split into two
- **THEN** the parent cell takes the shares its child leaves need, gaps included
- **AND** both child columns render fully inside the parent column instead of being clipped

#### Scenario: A split into columns

- **WHEN** In Progress is split directly into two side-by-side cells
- **THEN** In Progress takes two leaf shares of the row

#### Scenario: A narrow window below the floors

- **WHEN** the window is narrower than the summed leaf floors
- **THEN** every leaf column keeps its detail floor
- **AND** the flow scrolls sideways rather than squishing the columns

### Requirement: Mini columns share the window width evenly

At Mini on a wide window, the four top-level stage columns of cards flows and the initiatives flow
SHALL divide the board width equally and line up. The dependency workflow SHALL omit Done and
divide the same width equally among its three live stages. Every column SHALL keep its full header
name, count and controls, at least the 112 px Mini leaf floor, with tiles wrapping inside; a long
header widens its column and the flow scrolls sideways.

#### Scenario: A wide window at Mini

- **WHEN** a person switches a board to Mini on a wide window
- **THEN** the cards and initiatives flows show four top-level stage columns sharing one width and left edges
- **AND** the dependency workflow shows its three live stages sharing one width
- **AND** every column name is shown in full
- **AND** the tiles wrap inside their column

#### Scenario: A long column name at Mini

- **WHEN** a column's name is longer than its equal share
- **THEN** that column widens to show the whole name
- **AND** the flow scrolls sideways instead of clipping the name

#### Scenario: Mini on a handheld screen

- **WHEN** a person switches to Mini on a handheld screen
- **THEN** the flow's columns still show side by side at a shared overview width

### Requirement: A collapsed lane is a strip in its orientation

A collapsed column or subcolumn SHALL draw as a vertical strip inset from its parent with a rounded
accent border. A collapsed row sub-lane SHALL draw the same strip horizontally: inset from its
column, with all four borders, rounded corners and its count to the right of its name. Both wear
the stage or WIP accent tint, expand control and name, hide contents until expanded, and the last
open row absorbs leftover height so a folded last row keeps the same inset at the bottom.

#### Scenario: Folding a row sub-lane

- **WHEN** a person collapses a row sub-lane of a rows split
- **THEN** it becomes a horizontal strip inset from its column with rounded corners and all four borders
- **AND** its count sits to the right of its name
- **AND** its expand control and name stay visible, and its cards are hidden until it is expanded

#### Scenario: Folding the last row

- **WHEN** the last row of a rows split is collapsed while a row above stays open
- **THEN** the open row takes the remaining height
- **AND** the folded strip sits at the bottom with the same inset as a folded column

#### Scenario: Folding a column

- **WHEN** a person collapses a top-level column or a subcolumn
- **THEN** it becomes a vertical strip inset from its parent with the same rounded accent styling, count and name

#### Scenario: Expanding a folded strip

- **WHEN** the person expands a folded row or column
- **THEN** its cards or child cells return

### Requirement: An initiative keeps its people in the foot beneath the progress reading

At **Summary** and **Full** an initiative card SHALL show its assigned people in the footer band beneath the progress bar and percentage, drawn even when people are the only content there; they never repeat on the progress row. A regular Full card SHALL put its people at the right of its footer band with its other foot facts, keeping tags and sub-task progress in the body meta row; people alone still draw the foot.

#### Scenario: An initiative at Full

- **WHEN** an initiative card with people and a progress reading is shown at **Full**
- **THEN** its people sit in the footer band below the progress bar and percentage
- **AND** the progress row does not repeat them

#### Scenario: An initiative at Summary

- **WHEN** the same initiative is shown at **Summary**
- **THEN** its people sit in the footer band below the progress bar and percentage
- **AND** the progress row does not repeat them

#### Scenario: People are the only footer content

- **WHEN** a card has people but no due date, link, Done stamp or other footer content
- **THEN** the footer band is still drawn and holds the people

#### Scenario: A regular Full card

- **WHEN** a regular Full card has assignees
- **THEN** its people sit at the right of the footer band, not in the body meta row
- **AND** its tags and sub-task progress remain in the body meta row

### Requirement: A folded column or subcolumn releases its width to its parent

At Compact, Summary and Full detail, a folded column or subcolumn SHALL count only its rail in its
parent’s width, not a leaf column’s share. The parent column SHALL narrow to its open leaves plus
the folded rails, and the freed width SHALL go to the other columns. When every cell is folded,
the column SHALL keep its rails and its header without a leaf share. Expanding SHALL restore the
width.

#### Scenario: Folding a sub-column

- **WHEN** a person folds one subcolumn of a top-level column split into two side-by-side leaves
- **THEN** the folded subcolumn is a narrow rail
- **AND** the parent column narrows to one open leaf plus the rail
- **AND** the other top-level columns take the freed width

#### Scenario: Folding every sub-column

- **WHEN** every subcolumn of a split column is folded
- **THEN** the parent column keeps only its rails and enough width for its header
- **AND** it takes no leaf share of the row

#### Scenario: Expanding a sub-column

- **WHEN** the person expands a folded subcolumn
- **THEN** its leaf share returns and the parent column widens again

#### Scenario: Mini on a wide window

- **WHEN** a person folds a cell inside a split column at Mini on a wide window
- **THEN** the four top-level stage columns keep their equal shares
- **AND** the open cells inside the split column take the folded cell’s room

### Requirement: A folded row does not set its parent’s width

At Compact, Summary and Full detail, a folded row SHALL NOT set its parent’s width; the widest
open row SHALL. Expanding the row SHALL make it count again.

#### Scenario: Folding the widest row

- **WHEN** one row of a rows split is folded
- **THEN** its parent’s width follows the widest row that is still open
- **AND** the folded row does not hold the parent at its former width

#### Scenario: Expanding a folded row

- **WHEN** the person expands the folded row
- **THEN** its width counts again

### Requirement: A comment offers # issue references with the board-first picker

Typing `#` in a comment SHALL open the same issue picker, offering active cards on the board in view
until a query is typed and workspace-wide matches after that. Choosing a card SHALL keep its readable
title in the composer and post a linked card reference; the comment SHALL draw a card chip, and
clicking that chip SHALL open the referenced card on its own board.

#### Scenario: Referencing an issue in a comment

- **WHEN** a person types `#` in a comment
- **THEN** the picker lists active cards on the board in view, excluding the current card and archived cards

#### Scenario: Searching beyond the board in a comment

- **WHEN** the person types a query matching work on another board
- **THEN** that workspace card is offered and choosing it inserts its title in the comment composer

#### Scenario: Opening a referenced issue from a comment

- **WHEN** the person sends the comment and clicks the card chip it draws
- **THEN** the referenced card opens, including when it lives on another board

### Requirement: An inherited criterion follows its lane’s boundary

A criterion SHALL gate leaving the lane that lists it, not movement within that lane’s subtree.
Moving a card from one subcolumn to a sibling under the same parent SHALL pass while the parent’s
criteria are unticked; a subcolumn’s own criteria SHALL still refuse the move. Leaving the parent
for another sibling lane or a later stage SHALL refuse while the parent’s criteria are unticked.
The drag preview, move result and notice SHALL use the same set of criteria the move leaves.

#### Scenario: Moving between Dev’s subcolumns

- **WHEN** Dev lists an unticked criterion and a card moves from Dev’s Column 1 to Column 2
- **THEN** the drag preview stays ordinary and the card moves
- **AND** Dev’s criterion remains unticked

#### Scenario: Leaving Dev for a later stage

- **WHEN** that card moves from Dev’s Column 2 to Done while Dev’s criterion is unticked
- **THEN** the drag preview refuses and the drop leaves the card in Column 2
- **AND** the refusal names Column 2 and counts Dev’s unticked criterion

#### Scenario: A subcolumn’s own criterion

- **WHEN** Column 1 also lists its own unticked criterion
- **THEN** moving from Column 1 to Column 2 is refused until that criterion is ticked

### Requirement: Nested exit criteria name the applying column

Each criterion SHALL carry the lane that lists it. When any effective criterion is inherited from
another lane, the Full card checklist and the side drawer’s Exit criteria rows SHALL name the
applying column on each row (`via Dev`) with the title `Applied by Dev`. When every criterion
belongs to the card’s own cell, no source label SHALL be drawn. The labels SHALL follow a lane
rename and SHALL NOT change counts, ticks, order, status, moves or warnings.

#### Scenario: Criteria inherited from a parent column

- **WHEN** Dev lists an unticked criterion and a card sits in Dev’s Column 1
- **THEN** the Full card checklist row shows `via Dev` and title `Applied by Dev`
- **AND** the drawer’s Exit criteria row shows the same source label

#### Scenario: Parent and own criteria together

- **WHEN** Column 1 adds its own criterion beneath Dev’s criterion
- **THEN** each row names its own applying column
- **AND** the parent’s criteria stay before Column 1’s own

#### Scenario: A single cell’s own criteria

- **WHEN** a card sits in a cell whose only criteria are its own
- **THEN** the Full checklist and drawer draw no repeated column name

#### Scenario: Summary, Compact and Mini keep counts

- **WHEN** the board is read at Summary, Compact or Mini
- **THEN** Summary shows the chip with ticked/total counts and no source label
- **AND** Compact and Mini draw no exit-criteria marker but keep the counts in their accessible name and hover reading

### Requirement: Edit layout offers two controls on every editable lane

An editable lane header in Edit layout SHALL carry exactly two edit controls, in order: **Layout
options** and **Column properties**, shared by the cards flow, the initiatives flow and the
template editor. **Layout options** SHALL open an anchored menu of the lane's structural actions;
**Column properties** SHALL open the lane's settings popover.

#### Scenario: A lane header has two controls

- **WHEN** a person enters Edit layout on a board with cards and initiatives flows
- **THEN** each editable lane header shows only **Layout options** and **Column properties** in its edit control cluster, in that order
- **AND** pressing **Layout options** opens the lane's structural menu
- **AND** pressing **Column properties** opens the lane settings popover

#### Scenario: Column properties holds the fields, not removal

- **WHEN** a person opens Column properties on a cards cell
- **THEN** the popover edits its name, WIP limit, kind, policy and exit criteria
- **AND** **Remove lane** is offered in Layout options, not in the popover

#### Scenario: Layout options closes cleanly

- **WHEN** a person presses Escape, presses outside the open Layout options menu, or scrolls the board
- **THEN** the menu closes without changing the design
- **AND** Escape returns focus to the Layout options trigger

### Requirement: Layout options lists the lane's allowed structural actions

**Layout options** SHALL list every structural action the lane allows and no other: split into
columns or rows, add a column or row to a split, flip columns ↔ rows, move, insert a sibling
after, duplicate and remove. A typed top-level column SHALL offer no move, insert, duplicate or
remove item. An unavailable action SHALL stay visibly disabled and name its reason.

#### Scenario: A nested column's layout menu

- **WHEN** a person opens Layout options on a column cell
- **THEN** the menu offers Move left, Move right, Split into columns, Split into rows, Insert column after, Duplicate column and Remove lane
- **AND** when its parent arranges cells as rows those move and sibling items read Move up, Move down, Insert row after and Duplicate row

#### Scenario: A split container's layout menu

- **WHEN** a person opens Layout options on a split lane
- **THEN** it offers Add column (or Add row) and Flip columns ↔ rows

#### Scenario: A typed top-level column's layout menu

- **WHEN** a person opens Layout options on Backlog
- **THEN** it offers Split into columns and Split into rows
- **AND** it offers no Move, Insert, Duplicate or Remove lane item

### Requirement: The edit-mode status badge is centred and reads edit mode

While Edit layout is open, the amber status badge SHALL read **edit mode** and SHALL NOT include
the words “unsaved changes”. On a wide window it SHALL sit in the middle of the board's secondary
bar, between the left-hand create actions and the right-hand reading and design controls, without
changing the bar's height, wrapping or action reachability. On a handheld screen the badge SHALL
stay in the bar's state slot and keep the same words.

#### Scenario: A wide board in Edit layout

- **WHEN** a person enters Edit layout on a wide window
- **THEN** the amber badge reads **edit mode**
- **AND** it sits between the create actions and the right-hand controls rather than at the far left
- **AND** the secondary bar stays on one row with every action reachable

#### Scenario: A handheld board in Edit layout

- **WHEN** a person enters Edit layout on a handheld screen
- **THEN** the amber badge reads **edit mode** in the bar's state slot

### Requirement: Remove lane wears the danger treatment in Layout options

In the **Layout options** menu, **Remove lane** SHALL wear the danger treatment: rose text and icon
with a rose hover ground when enabled, and a muted rose when disabled. A disabled **Remove lane**
SHALL keep its refusal reason.

#### Scenario: Removing an empty lane

- **WHEN** a person opens Layout options on a removable lane
- **THEN** **Remove lane** is rose and its hover ground is rose

#### Scenario: Refusing removal of an occupied lane

- **WHEN** a person opens Layout options on a cards lane holding cards
- **THEN** **Remove lane** is disabled in muted rose and still says why it cannot be removed

### Requirement: Edit-mode lane headers keep their content centred

In Edit layout, lane headers SHALL keep the same vertical height and centring as outside Edit
layout: a standard header's name and edit controls SHALL sit at the header's vertical midpoint, and
a WIP band SHALL stay flush with the header's top edge.

#### Scenario: A standard lane header

- **WHEN** a person enters Edit layout
- **THEN** each standard lane header has the same height as it had outside Edit layout
- **AND** its name and controls sit centred vertically within it

#### Scenario: An over-limit lane header

- **WHEN** a lane over its WIP limit is shown in Edit layout
- **THEN** its hazard band stays flush with the header's top edge
- **AND** the header keeps its read-mode height

### Requirement: A workflow row hints when more columns scroll off screen

A workflow row whose columns extend beyond its visible width SHALL show a subtle hint on an edge
with more content: a soft fade scrim and a round chevron signal vertically centered in the row.
The right hint SHALL show while content extends right; the left after scrolling past the start;
neither when the row fits or reaches that edge. The hint SHALL take no pointer events, change no
layout, and be hidden on handheld screens where the column strip names the columns.

#### Scenario: A workflow wider than the window

- **WHEN** a person opens a board whose Cards flow extends past the visible right edge
- **THEN** that row shows the right-edge scrim and vertically centered round chevron
- **AND** its left edge shows no hint while the row is at its start

#### Scenario: Scrolling to the far end

- **WHEN** the person scrolls that workflow row to its last column
- **THEN** the right hint disappears and the left hint appears
- **AND** scrolling to a middle position shows both hints

#### Scenario: Per-row hints

- **WHEN** two workflow rows both overflow and one is scrolled
- **THEN** only that row changes its hint states

#### Scenario: A row that fits has no hint

- **WHEN** every column of a workflow fits within the window
- **THEN** that row shows neither edge hint

#### Scenario: A handheld screen

- **WHEN** the board is read on a handheld screen
- **THEN** the edge hints are hidden while the header strip names the row's columns

### Requirement: Top-level column names step up from sub-columns

A top-level column name SHALL use the body type step in capitals. A sub-column name SHALL use the
meta type step in normal case. A workflow header SHALL use the title type step, clearly above the
body top-level column names.

#### Scenario: A top-level column and its sub-column

- **WHEN** a card sits in the Dev sub-column under In Progress
- **THEN** In Progress is drawn in capitals at the body size
- **AND** Dev is drawn in normal case at the smaller meta size

#### Scenario: Workflow headers match columns

- **WHEN** the Cards workflow header and the Backlog column header are visible together
- **THEN** the workflow header uses the title type step above the column header's body size

### Requirement: Coordination boards use the team board secondary-bar order

On a wide window, a program board's secondary bar SHALL follow the team order: Detail and
Connections first, then design actions, with **Save** and **Cancel** replacing them in edit mode.
Where offered, **Edit objectives** precedes **Board settings**. A portfolio board SHALL omit Detail
and Connections, ordering **Edit objectives** where offered then **Board settings**. Permissions
and offers SHALL NOT change.

#### Scenario: A program board

- **WHEN** a person opens a program board on a wide window
- **THEN** Detail and Connections precede Edit layout
- **AND** Edit layout precedes Board settings

#### Scenario: A portfolio board

- **WHEN** a person opens a portfolio board on a wide window
- **THEN** no Connections control is drawn
- **AND** no Detail control is drawn
- **AND** Edit objectives precedes Board settings

#### Scenario: Entering edit mode

- **WHEN** a person enters Edit layout on a program board
- **THEN** Save and Cancel stand where the design actions sit, after the reading controls

### Requirement: A Full card's tags sit at the left of its meta row

At **Full**, a regular card's tags SHALL sit at the left of its body meta row beside sub-task progress; people sit in the footer, not the meta row, and tags alone still draw the row. A wide initiative's tags SHALL sit at the left of its footer band beneath progress. Tags appear once on the face; Summary shows none.

#### Scenario: A card with tags and other foot facts

- **WHEN** a regular Full card carries tags, sub-task progress and people
- **THEN** its tags sit first on the left of the body meta row with the progress pill
- **AND** the people sit on the right of the footer band
- **AND** the tags appear nowhere else on the card face

#### Scenario: Tags are the only footer content

- **WHEN** a regular Full card carries tags and no progress or people
- **THEN** the body meta row is still drawn and holds the tags at its left
- **AND** no empty footer band is drawn

#### Scenario: A wide initiative with tags

- **WHEN** an initiative card carrying tags is shown at Full
- **THEN** its tags sit at the left of the footer band beneath its progress reading

### Requirement: The drawer More actions open in an anchored pop-up menu

The card drawer's **More** control SHALL open its actions in a small pop-up menu anchored to the
control, not an expanding block that moves the drawer. Opening or closing it SHALL NOT shift the
drawer's content. The menu SHALL keep the existing actions, wording, disabled reasons and
confirmations. Escape SHALL close it without closing the drawer and restore focus to **More**; an
outside click, scroll or resize SHALL close it, and choosing an action closes it first.

#### Scenario: Opening More on a card

- **WHEN** a person opens a card in the drawer and presses **More**
- **THEN** a small menu opens beside the More control with Duplicate, Cancel and Delete for an in-play delivery card
- **AND** the title, fields and tabs in the drawer do not move
- **AND** the menu stays inside the viewport

#### Scenario: Escape or clicking away

- **WHEN** the menu is open and the person presses Escape
- **THEN** the menu closes, the drawer stays open, and focus returns to More
- **WHEN** the person clicks outside the menu
- **THEN** the menu closes without closing the drawer

#### Scenario: Choosing an action

- **WHEN** the person chooses Cancel, Discard, Archive, Duplicate or Delete from the menu
- **THEN** the menu closes first and the action runs with its existing confirmation and result

#### Scenario: An unavailable action

- **WHEN** Duplicate is not allowed for the item or **More** is opened on a completed item
- **THEN** the unavailable action keeps its stated reason or the menu offers Archive instead of Cancel or Discard

### Requirement: Overview puts Priority and Type on one row

When the Overview **Details** are expanded, the card drawer's properties SHALL place **Priority**
and **Type** side by side in one row, each occupying one column of the two-column field grid. On an
initiative, **Status** SHALL span the row and **Priority** SHALL share the next row with
**Category** in the same two columns. Both controls SHALL fit inside their column without
overflowing the drawer or the properties card.

#### Scenario: A card in the Overview drawer

- **WHEN** a person opens a card in the side drawer on Overview and expands Details
- **THEN** Priority and Type sit on the same row beneath Status and Column
- **AND** Priority is in the left column and Type in the right
- **AND** both controls stay inside the properties card

#### Scenario: An archived card

- **WHEN** an archived card is read on Overview and Details is expanded
- **THEN** its Status takes the full row and Priority and Type share the next row

#### Scenario: An initiative in the Overview drawer

- **WHEN** a person opens an initiative in the side drawer on Overview and expands Details
- **THEN** its Status takes the full row
- **AND** Priority sits in the left column and Category in the right on the next row
- **AND** Parent follows that row

### Requirement: Overview dropdowns align None and keep only one open

In the drawer's Overview fields, the None option in a Priority or Type dropdown SHALL keep an
empty leading slot so its text aligns with the other option labels while drawing no mark. Opening
one of the two dropdowns SHALL close the other; clicking outside or pressing Escape SHALL close
the open menu.

#### Scenario: None alignment

- **WHEN** a person opens a Priority or Type dropdown
- **THEN** None has no glyph or mark
- **AND** its text starts at the same horizontal position as the other options' labels

#### Scenario: Switching dropdowns

- **WHEN** Priority is open and the person opens Type
- **THEN** Priority closes before Type opens
- **AND** only one menu is visible

#### Scenario: Dismissing a menu

- **WHEN** the open Priority menu is dismissed by Escape or an outside click
- **THEN** the menu closes and the drawer stays open

### Requirement: The drawer header keeps type, title and blocking in two rows

The drawer header SHALL put the type chip, when present, on the utility row with watch,
**Connections**, **More** and Close; the title and **Mark blocked** sit below. A card from another
board SHALL NOT draw a board chip or an Open on board button beside the type; the notice under
the title is the one board link in the drawer. Type chip labels SHALL stay whole and wrap rather
than clip; an untyped item leaves no blank band and a long title wraps in full.

#### Scenario: A typed card

- **WHEN** a person opens a card that has a type
- **THEN** its type chip shares the utility row with Connections and Close
- **AND** the title sits directly below that row with Mark blocked on the same line

#### Scenario: A card from another board

- **WHEN** a person opens a card whose board differs from the board in front of them
- **THEN** its type chip shows its full label
- **AND** no board chip or Open on board control sits in the utility row
- **AND** the notice under the title carries the Open on action for its board

#### Scenario: A narrow utility row

- **WHEN** the type chip and the utility-row controls share a narrow drawer
- **THEN** the type chip wraps whole rather than clipping
- **AND** the controls keep their size and remain visible

#### Scenario: A card with no type

- **WHEN** a person opens a card with type None
- **THEN** no type chip or empty type band is drawn above the title
- **AND** the title sits at the same height below the utility row as on a typed card
- **AND** Mark blocked stays beside the title

#### Scenario: A long title

- **WHEN** a card has a title too long for one line in the drawer
- **THEN** the title wraps onto multiple lines and the field grows to show every line
- **AND** no line is clipped vertically and nothing runs off the side
- **AND** Mark blocked stays beside the top of the title

### Requirement: The Due row fills both columns beneath the target window

In the card drawer's **Overview** expanded properties, **Target start** and **Target end** SHALL
be separate labelled fields side by side on one two-column row. No combined **Target dates** label
SHALL stand in their place. The next row SHALL span both columns: **Due**'s label and explanation
SHALL fill the left column while its date field and due-soon or overdue chip sit in the right
column directly beneath **Target end**. On a phone the Due row SHALL stack its left and right parts
full width.

#### Scenario: An item with a target window and an overdue due date

- **WHEN** a person expands Details for an item with target start, target end and an overdue due date
- **THEN** Target start and Target end sit side by side on the first row
- **AND** on the next row the Due label and explanation fill the left column
- **AND** the due date sits in the right column beneath Target end
- **AND** the overdue chip sits beneath the date in that right column

#### Scenario: An item without a due date

- **WHEN** a person expands Details for an item that has target dates and no due date
- **THEN** the empty Due date still sits in the right column beneath Target end
- **AND** the left column still carries the Due label and explanation

#### Scenario: A phone

- **WHEN** a person opens the Overview drawer on a phone and expands Details
- **THEN** the Due row stacks the label and explanation above the full-width date field

### Requirement: Chips and controls stay out of text selection

Buttons, warning chips, priority marks, tag pills, due chips and other action chrome SHALL NOT
select their text when pressed or dragged over, so expanding a warning or pressing a mark never
leaves a highlighted label. Form fields, editable text, card descriptions and drawer prose that
carries copyable words SHALL remain selectable.

#### Scenario: Expanding a warning

- **WHEN** a person presses a warning chip in the drawer
- **THEN** the chip's label is not added to the document selection
- **AND** its expanded reason and cards remain readable

#### Scenario: Pressing a card mark

- **WHEN** a person presses a card's priority mark, tag pill or due chip
- **THEN** their text is not selectable

#### Scenario: Copying a field or description

- **WHEN** a person selects text in a drawer field or description
- **THEN** the words remain selectable and copyable

### Requirement: An initiative drag's cursor reads the destination under the pointer

While an initiative is in the air, cards on the initiatives flow SHALL give up pointer events so
the cell beneath answers. A destination that accepts it SHALL show the grabbing cursor; one that
refuses it — another section, empty space, a column header, another card, or a cards workflow —
SHALL show the no-drop cursor and carry `data-drop-refusal`. A cards workflow SHALL show that
cursor everywhere inside it, cards included. A refused release SHALL leave the initiative in place.

#### Scenario: Hovering another card in a refusing section

- **WHEN** a person drags an initiative with work below over another initiative card in another section
- **THEN** that card gives way to its cell and the cell shows the no-drop cursor
- **AND** the flow carries `data-drop-refusal`
- **AND** releasing leaves the dragged initiative where it was

#### Scenario: Hovering a card in a section that accepts it

- **WHEN** a person drags an initiative within its own section over another card there
- **THEN** the cell shows the grabbing cursor
- **AND** the flow carries no drop refusal

#### Scenario: Hovering a cards workflow

- **WHEN** a person drags an initiative over a cards workflow, including over one of its cards
- **THEN** the cards workflow carries `data-drop-refusal` and the pointer shows the no-drop cursor
- **AND** releasing leaves the initiative in the initiatives flow

### Requirement: The secondary bar's actions share one height

On a wide board secondary bar, **New card**, the workflow chooser, **New initiative**, **Edit
layout**, **Board settings** and **Save**/**Cancel** SHALL match the height of **Activity**,
**Connections** and **Filters**. The bar SHALL keep its one-row height and coarse-pointer
targets SHALL keep their tap floor.

#### Scenario: Reading the wide secondary bar

- **WHEN** a person opens a team board on a wide window
- **THEN** New card, New initiative, Edit layout and Board settings are the same height as Activity, Connections and Filters
- **AND** the workflow chooser beside New card matches them

#### Scenario: Editing the layout from the bar

- **WHEN** a person enters Edit layout
- **THEN** Save and Cancel are the same height as the other bar controls

### Requirement: Relationships omits supplementary helper copy

In the drawer's **Relationships** tab, planned dates, dependencies and card mentions SHALL show
only their headings, counts and records. They SHALL NOT include explanatory paragraphs or
instructional empty text about target windows, due dates, links not blocking, how waiting links
are made, typing `#`, or mentions being context. An empty relationship group SHALL read **Nothing.**

#### Scenario: Planned dates

- **WHEN** a person opens Relationships for an initiative with planned dates
- **THEN** the planned and actual date rows are shown without an explanatory paragraph below them

#### Scenario: Empty dependencies and mentions

- **WHEN** an item has no dependencies or card mentions
- **THEN** each empty group shows **Nothing.**
- **AND** no disclaimer or instruction sentence is drawn beneath the groups

### Requirement: A card's type is a soft-tint header strip under a 3px cap

On Full and Summary a typed card SHALL draw a 3px cap over a soft-tinted header strip: 24px at
Full and 22px at Summary. The strip carries its icon and bold uppercase name at the left in the
type's wash, hairline and contrast-safe ink; the name MUST NOT truncate and MAY wrap. On Full its
right holds one status pill and one priority square; Waiting on N stays on the parent row. Type
None draws none; a lone priority on a type None Full card joins the title row.

#### Scenario: The seeded card types

- **WHEN** User Story, Task, Bug and Spike cards are drawn at Full in the light theme
- **THEN** User Story has cap `#0284c7`, strip `#f0f9ff`, hairline `#e0f2fe`, text `#0c4a6e` and icon `#0369a1`
- **AND** Task has cap `#64748b`, strip `#f2f6fa`, hairline `#e2e8f0` and text/icon `#334155`
- **AND** Bug has cap `#e11d48`, strip `#fff1f2`, hairline `#ffe4e6`, text `#881337` and icon `#be123c`
- **AND** Spike has cap `#d97706`, strip `#fffbeb`, hairline `#fef3c7`, text `#78350f` and icon `#b45309`

#### Scenario: A card with several warning badges

- **WHEN** a Full card with a type carries several warnings and waits on other work
- **THEN** its full type name sits in the header strip and is not clipped or ellipsized
- **AND** the strip's right holds at most one status pill and the priority square
- **AND** any further warnings sit in a secondary row in the body
- **AND** `Waiting on N` sits on the parent row in the body, not in the strip

#### Scenario: Header heights at Full and Summary

- **WHEN** the same typed card is shown at Full and then at Summary
- **THEN** its header strip is 24px at Full and 22px at Summary
- **AND** the 3px cap, 15px icon, label typography and 20px priority square stay the same
- **AND** the Summary header stays slightly tighter than Full

#### Scenario: A type None card and an initiative

- **WHEN** a card has type None, or an initiative has no category
- **THEN** no cap or tinted strip is drawn
- **WHEN** a type None Full card has only priority as a top-right mark
- **THEN** the priority square sits at the top-right of the title row and no empty header strip is drawn
- **WHEN** a type None Full card also has a status mark such as Blocked or Unowned
- **THEN** a bare header row holds the status and priority
- **WHEN** an initiative wears a category
- **THEN** its category uses the same cap and header strip and wraps its name rather than truncating

#### Scenario: External dependency cards

- **WHEN** an external dependency card with a type or category is drawn at Full or Summary
- **THEN** its identity is the same cap and soft-tinted header strip

### Requirement: A blocked card wears the rose surface with a stronger header

On a blocked card the blocked state SHALL own the rose palette: solid-rose-700 cap, rose-100 header strip, rose-800 type/category icon and label ink, rose-50 card/body/footer/exit criteria, rose-200 hairlines and priority border, rose-300 outer border, rose-100 callout and solid-rose Blocked pill. An initiative keeps its rose surface and stack; Compact keeps its blocked accent and Mini its type tile and marker.

#### Scenario: A blocked card

- **WHEN** a typed card is blocked at Full or Summary
- **THEN** its whole surface, body, footer and exit-criteria section are rose-50
- **AND** its header strip and blocker callout are rose-100 with hairline rose-200
- **AND** its 3px cap is solid-rose-700 and its type icon and label ink are rose-800
- **AND** its type name and icon glyph remain visible
- **AND** its priority-square border is rose-200 when the priority square is shown
- **AND** its outer border is rose-300 and its Blocked pill is solid rose
- **AND** no other warning is drawn on the card

#### Scenario: Blocked at Compact or Mini

- **WHEN** a blocked card is drawn at Compact
- **THEN** its row uses the rose-50 surface and its left accent is rose-200 with a rose-300 divider, 4px solid-rose-700 cap and rose-800 Ban glyph
- **AND** the blocked accent replaces the type/category accent and its icon
- **AND** no separate Blocked pill is drawn, while the accessible name and hover reading keep Blocked, the reason and the type/category name
- **WHEN** a blocked card is drawn at Mini
- **THEN** the tile keeps its type colour and rose marker

#### Scenario: An unblocked card

- **WHEN** a typed card is not blocked
- **THEN** its header strip and card surface keep their normal type and surface colours
- **AND** its outer border is slate-200

### Requirement: A Compact card embeds its type icon in the tinted left accent

At **Compact**, a non-blocked typed card SHALL draw a 4px saturated cap over a soft-tinted left
accent slice carrying its icon — chosen or default — in the header icon tone. An initiative uses
its category's colour and icon; one with no category draws no accent. No type label words appear;
the name stays in the reading. Type None keeps the 4px edge alone. A blocked card uses the blocked
accent instead. Boundary cards follow the same rule.

#### Scenario: A typed Compact card

- **WHEN** a non-blocked typed card is drawn at Compact detail
- **THEN** its tinted left accent slice carries the type icon in the type's icon tone
- **AND** the 4px saturated cap sits on the accent's left edge
- **AND** the type label words do not appear on the row
- **AND** the type name remains in the row's accessible name and hover reading

#### Scenario: An initiative at Compact

- **WHEN** a non-blocked initiative with a category icon is drawn at Compact detail
- **THEN** its tinted left accent slice uses the category's colour tokens and carries the category icon
- **AND** an initiative with no category draws no accent or icon

#### Scenario: A blocked Compact card

- **WHEN** a card that would otherwise have a type or category icon is blocked at Compact
- **THEN** the blocked accent replaces the type/category accent and icon
- **AND** the blocked mark stays in the left accent with no separate Blocked pill

#### Scenario: A Compact card with no icon

- **WHEN** an unblocked Compact card has type None
- **THEN** no type icon is drawn beside the accent edge
- **AND** the 4px accent edge stands alone

#### Scenario: A boundary card at Compact

- **WHEN** an external dependency card with a typed identity is drawn at Compact detail
- **THEN** its type icon sits inside its tinted left accent slice
- **AND** the 4px cap bounds that slice on the left

### Requirement: Card body and footer spacing is compact

On **Full** a card body SHALL use 4px top and bottom padding with a 2px vertical gap between its rows. Its blocker callout SHALL use 4px vertical padding; footer and exit-criteria sections SHALL use 2px top and bottom padding, and a checklist row SHALL use 1px vertical padding. On **Summary** the title row SHALL use 4px top and bottom padding. Wide initiative cards at Full SHALL use the same tight body and footer spacing.

#### Scenario: A Full card

- **WHEN** a Full card is drawn
- **THEN** its body has 4px top and bottom padding and a 2px vertical gap
- **AND** its footer uses 2px top and bottom padding
- **AND** its blocker callout uses 4px vertical padding

#### Scenario: An exit-criteria section

- **WHEN** a Full card shows its exit-criteria checklist
- **THEN** the section has 2px top and bottom padding
- **AND** each checklist row has 1px top and bottom padding

#### Scenario: A Summary card title

- **WHEN** a card is drawn at Summary
- **THEN** its title row has 4px top and bottom padding
- **AND** the title sits higher between the header strip and the footer than a Full title

#### Scenario: A wide initiative at Full

- **WHEN** a wide initiative card is drawn at Full
- **THEN** its body and footer use the same tight spacing as a regular Full card

### Requirement: An initiative category may carry an icon beside its name

An initiative category SHALL carry an icon from the curated set, chosen in its combined appearance popup in Board settings' Initiatives tab and carried by templates. Wherever a category is shown with a colour mark — card header strip, boundary identity, drawer picker, card-menu lists and template list — the icon SHALL draw in the category's colour: its chosen glyph or the Launch rocket default, never a dot. It derives nothing.

#### Scenario: Choosing a category icon in Board settings

- **WHEN** a person picks an icon for an initiative category in its combined appearance popup and closes it
- **THEN** the category trigger shows that icon in the category's colour
- **AND** the category header strip on every initiative that wears it shows the same icon in the category's icon tone
- **AND** the drawer Category picker and card-menu Category lists show the icon in place of the colour dot

#### Scenario: A category icon survives a round trip

- **WHEN** a board with a category icon is reloaded, saved as a template and copied into a new board
- **THEN** the icon is still carried by the category and drawn on the new board's initiative cards

### Requirement: A wide initiative card wears a stacked identity

An unselected wide initiative card SHALL wear a rounded surface with a pale stacked sheet beneath
it, an uppercase **Initiative** label with a target glyph and a `done/total cards` pill counting
delivery leaves. It shows title, lineage, pips, progress bar, percentage, tags and people. A
category adds its soft-tint cap strip above the identity row; none with no category. Empty
initiatives draw no pill, percentage or bar.

#### Scenario: An initiative at Full

- **WHEN** an unselected initiative with delivery work below it is drawn at Full
- **THEN** its bottom stack, Initiative label, `done/total cards` pill, progress bar, percentage and
  people are visible
- **AND** it draws its own stacked identity rather than a card type strip

#### Scenario: Blocked initiative

- **WHEN** an unselected initiative is blocked
- **THEN** its surface and bottom stack use the blocked rose palette

### Requirement: Initiative cards stay distinct at Summary, Compact and Mini

At Summary an initiative SHALL keep its bottom stack, Initiative label, cards pill, title, progress bar and percentage without an item-count line. Compact and Mini SHALL keep their initiative identity as specified below. Every initiative SHALL be able to carry a board-owned category from the drawer, context menu and settings, and no surface calls that vocabulary a kind.

#### Scenario: An initiative at Summary

- **WHEN** the same initiative is drawn at Summary
- **THEN** the Initiative label, cards pill, title, progress bar, percentage and bottom stack are visible without an item-count line

#### Scenario: Category controls

- **WHEN** a person opens Board settings, a template editor, the card menu or the drawer
- **THEN** each offers the board's initiative categories labelled Category, never Kind
- **AND** every surface labels that vocabulary Category

### Requirement: Compact and Mini initiatives keep a stacked identity

At Compact an initiative SHALL always show an accent slice — its category tint and icon when set, otherwise reserved indigo with a Target glyph — a bottom stack cue and its rollup percentage. At Mini it SHALL keep a 24×24 hit area with a smaller stacked tile and a Target glyph, category-coloured when set, and its status dot top-right. Hover and accessible readings SHALL name Initiative.

#### Scenario: A bare Compact initiative

- **WHEN** a bare initiative is drawn at Compact
- **THEN** it wears the indigo Target accent slice and a bottom stack cue
- **AND** its accessible and hover readings name Initiative
- **AND** its row height stays within the Compact floor

#### Scenario: A categorized Compact initiative

- **WHEN** an initiative with a category is drawn at Compact
- **THEN** the accent slice uses the category tint and icon with the stack cue

#### Scenario: A Mini initiative

- **WHEN** an initiative is drawn at Mini
- **THEN** it keeps a 24×24 hit area with a smaller stacked tile, Target glyph and top-right status dot
- **AND** a category tints the tile while a blocked initiative uses a rose stack

### Requirement: Summary initiative keeps its inset stack under hover

At Summary an unselected wide initiative SHALL draw its bottom stack as an inset sheet narrower
than the card and peeking below it like the Full stack. Hovering the card SHALL NOT replace or
hide the stack.

#### Scenario: Hovering a Summary initiative

- **WHEN** a person hovers an unselected wide initiative card at Summary
- **THEN** its inset stack stays visible and keeps its width below the card

### Requirement: Create actions lead with a prominent plus

On the wide secondary bar, the **Card** and **Initiative** create actions SHALL each lead with a
prominent plus icon (`14px`, `2.5` stroke) as the add cue. Their visible words SHALL name what is
added, with no separate subject glyph, and their accessible names and 24px height SHALL stay
unchanged.

#### Scenario: The create actions on a wide board

- **WHEN** a team board is drawn on a wide window
- **THEN** the Card action shows a 14px plus with a 2.5 stroke and the word Card
- **AND** the Initiative action shows a 14px plus with a 2.5 stroke and the word Initiative
- **AND** neither action draws a separate card or lightbulb glyph
- **AND** both buttons keep their accessible names and shared 24px height

### Requirement: Item dates are real calendar days

Target start, target end and due date SHALL be a real `YYYY-MM-DD` calendar day between 1900-01-01
and 2100-12-31, or empty; any other value SHALL be refused before storage in the model, server and
API. A due date need not fall inside the target window — a promise before the plan is a warning,
never a refusal. A legacy stored value outside the rule SHALL stay readable until a date changes.

#### Scenario: A date that is not a real day is refused

- **WHEN** a caller supplies an impossible calendar day such as `2026-02-30`, an out-of-range year
  such as `9999-12-31`, or a non-date value in the drawer, bulk bar, card menu, API or workspace write
- **THEN** no date is stored and the previous value stays
- **AND** the API and workspace write answer `422`

#### Scenario: A promise before the plan is a warning, not a refusal

- **WHEN** a person sets a due date before the card's target window
- **THEN** the due date is stored
- **AND** the card shows **Due before target** rather than refusing the date

#### Scenario: A legacy stored non-day stays readable

- **WHEN** an item stored by an older version carries a target value outside the rule and a write
  changes neither target date
- **THEN** the item remains readable and the unrelated write is allowed

### Requirement: A target window never runs backwards

When both target dates are present, target start SHALL be on or before target end; equal days form
a one-day window and either side alone stays open-ended. A write that would reverse the window SHALL
be refused before anything is stored, leaving the item or selection unchanged, in every surface and
write path; a bulk write refuses the whole selection. A legacy stored reversed window remains
readable until a target date changes.

#### Scenario: The drawer refuses a target start after the target end

- **WHEN** a person enters a target start later than the card's target end in the drawer
- **THEN** the target start is not stored and the field keeps its previous value
- **AND** an inline message says target start must be on or before target end

#### Scenario: The drawer refuses a target end before the target start

- **WHEN** a person enters a target end earlier than the card's target start in the drawer
- **THEN** the target end is not stored and the field keeps its previous value
- **AND** an inline message names the target start as the date to respect

#### Scenario: The card menu keeps its date control open on a refusal

- **WHEN** a person sets a target date in the card menu that would reverse the window
- **THEN** the value is not stored and the date control stays open
- **AND** an inline message says why the date was refused

#### Scenario: Bulk target dates refuse the whole selection

- **WHEN** a person sets a target start or target end for several cards and any selected card
  would have a reversed window
- **THEN** no selected card's date changes
- **AND** an inline message names how many cards conflict

#### Scenario: Equal days and open ends are valid

- **WHEN** a person sets target start and target end on the same day, or clears one side
- **THEN** the date is stored and the window is a one-day or open-ended plan

#### Scenario: API and workspace item writes refuse a reversed window

- **WHEN** an API or workspace item write supplies a target start after the target end
- **THEN** the write is refused with `422` and the item stays as it was

#### Scenario: A legacy stored reversed window stays readable

- **WHEN** an item stored by an older version carries a reversed target window and a write changes
  neither target date
- **THEN** the item remains readable and the unrelated write is allowed
- **AND** changing a target date on that item brings the window under the rule

### Requirement: A Summary card draws a footer only when it has foot content

At Summary detail a card SHALL draw its footer band only when it carries a due date, an
exit-criteria chip or assigned people. When it has none of those, the card SHALL end at its title
row with no empty bordered footer band. When people are the only footer content the band SHALL
still be drawn.

#### Scenario: A bare Summary card

- **WHEN** a Summary card has no due date, exit criteria or assigned people
- **THEN** no footer band is drawn
- **AND** the card ends at its title row

#### Scenario: A Summary card with foot content

- **WHEN** a Summary card has a due date, an exit-criteria chip or assigned people
- **THEN** the footer band is drawn with that content

### Requirement: Card faces keep 6px horizontal padding

Card faces SHALL use 6px left and right padding for the type or category header strip, the Full and Summary body rows, footers, the exit-criteria checklist and an external dependency card body. A Compact row SHALL use 6px on both sides, with its left accent replacing the leading inset where present. A card's type label, priority marks, title and details SHALL align to that same edge.

#### Scenario: A Full card's sides

- **WHEN** a Full card is drawn
- **THEN** its header strip, body, footer and exit-criteria checklist use 6px left and right padding
- **AND** its type label and priority mark sit 6px from the card's sides

#### Scenario: A Summary card's sides

- **WHEN** a Summary card is drawn
- **THEN** its title row, progress row and footer use 6px left and right padding

#### Scenario: An external dependency card's sides

- **WHEN** an external dependency card is drawn at Full or Summary
- **THEN** its header strip and body use 6px left and right padding

#### Scenario: A plain Compact row's leading edge

- **WHEN** a Compact card without a left accent is drawn
- **THEN** its leading and trailing padding are 6px

### Requirement: Summary initiative title spacing

At Summary a wide initiative's title row SHALL have 4px top padding so its **Initiative** label clears the selected card's inset frame, and its title SHALL sit 4px below that label.

#### Scenario: A wide initiative at Summary

- **WHEN** a wide initiative card is drawn at Summary
- **THEN** its title row has 4px top padding
- **AND** its title has 4px of space below the Initiative label

### Requirement: Summary card footer height

At Summary a card's footer band SHALL use 4px top and bottom padding, keeping its chips and small avatars in one compact row.

#### Scenario: A Summary footer

- **WHEN** a Summary card has a due date, exit-criteria chip or people
- **THEN** its footer band uses 4px top and bottom padding
- **AND** its chips and small avatars stay on one row

### Requirement: Card filter choices stay selectable before matching work exists

Every defined card filter choice SHALL stay selectable whether or not a card matches it: types,
initiatives, priorities, tags, statuses, Date created, Last updated and Time in lane SHALL NOT be
dimmed or disabled for a zero count. The assignee filter SHALL be a searchable picker with
removable chips and **Unassigned**, capped with a type-to-narrow hint. A filter matching no current
card SHALL still be savable as a preset.

#### Scenario: A type with no active cards

- **WHEN** the board defines a card type that no active card currently wears
- **THEN** its filter checkbox is enabled and selecting it narrows to zero cards

#### Scenario: A future priority, tag, status or age filter is saved

- **WHEN** a person selects a priority, tag, status, date-created, last-updated or time-in-lane
  choice that matches no current card
- **THEN** the choice stays selectable and the set can be saved with a name

#### Scenario: A workspace person with no card here

- **WHEN** the workspace has a person with no card on the current board
- **THEN** searching the assignee filter offers that person and choosing them adds a removable chip
- **AND** no permanent list of every workspace person is drawn in the drawer

#### Scenario: A large directory

- **WHEN** more workspace people match the assignee search than the picker shows at once
- **THEN** the list caps its first page and tells the person to type to narrow the rest

### Requirement: Cards can be filtered by date created

Card filters SHALL offer a **Date created** choice of Any time, 7+ days old, 14+ days old and 30+
days old, matching cards created at least that many whole days before the current time. It SHALL
compose with the other card filters, count as one active filter, survive in a saved view, and
read from `?filters=created:<days>`. A card with no usable creation stamp SHALL not match an active
created filter. The Search view's filter block SHALL offer the same **Created** choice.

#### Scenario: A card's creation age

- **WHEN** a card was created 10 days ago
- **THEN** it matches 7+ days old and does not match 14+ days old
- **AND** a card created 3 days ago matches only Any time
- **AND** a card created exactly 7 days ago matches 7+ days old

#### Scenario: A saved or linked created filter

- **WHEN** a filter set with 7+ days old is saved or supplied as `?filters=created:7`
- **THEN** the same active filters and matching cards are read back

#### Scenario: A card without a usable creation stamp

- **WHEN** an active created filter is applied to a card whose creation stamp is not a usable time
- **THEN** that card does not match

#### Scenario: The Search view's Created field

- **WHEN** a person chooses a Created value in the board Search filter block
- **THEN** it applies the same date-created filter and counts it with the other active filters

### Requirement: The filter drawer pins an active-filter bar only when filtering

While no card filter is active, the Card filters drawer SHALL NOT show a card-count summary or a
header reading **N cards on this board**. When any card filter is active, the drawer SHALL show an
active-filter bar pinned in its header and visible while the body scrolls: it SHALL name the
matching saved view when one matches, otherwise read **Filters active**, state how many cards
match against the board's live cards (with the dimmed count in Dim mode), and offer **Clear
filters**.

#### Scenario: No filter is active

- **WHEN** a person opens the Card filters drawer with no filter active
- **THEN** no active-filter bar or card-count summary is drawn
- **AND** the drawer does not read how many cards are on the board across its flows

#### Scenario: A saved view is active while scrolled

- **WHEN** a person applies a saved view and scrolls the drawer body to its end
- **THEN** the active-filter bar stays visible in the drawer header and names the saved view
- **AND** it states the matching count and offers **Clear filters**

#### Scenario: An unsaved filter is active

- **WHEN** a person changes filter choices without matching a saved view
- **THEN** the active-filter bar reads **Filters active** and offers the matching count and **Clear filters**

#### Scenario: Clearing from the bar

- **WHEN** the person presses **Clear filters** in the active-filter bar
- **THEN** the filters clear, the bar disappears, and saved views remain

### Requirement: A drawer chip is removed only by its remove control

Inside the card drawer's **Tags** and **People** fields, removing a tag or a person SHALL happen
only when that entry's remove control is pressed. Pressing the entry's name, icon or background
SHALL NOT remove it, and the field wrapper SHALL NOT forward the press to another control.

#### Scenario: Pressing a tag chip's words

- **WHEN** a person opens a card carrying a tag and presses the tag's name inside the drawer's **Tags** field
- **THEN** the tag stays on the card
- **AND** pressing that tag's remove control removes it

#### Scenario: Pressing a person chip's words

- **WHEN** a person opens a card carrying an assignee and presses the assignee's name inside the drawer's **People** field
- **THEN** the assignee stays on the card
- **AND** pressing that person's remove control removes them

### Requirement: A multi-control drawer field is a control group

A card drawer field that holds several controls SHALL be a plain group, not a label that forwards
a press on its caption or empty space to one of its controls. **People**, **Tags** and **External
link** SHALL keep each input and button as its own hit target with its own accessible name.

#### Scenario: Pressing the External link caption

- **WHEN** a person presses the **External link** caption or the space beside its inputs
- **THEN** neither input receives focus from that press
- **AND** the label field, URL field and remove-link control still work on their own

### Requirement: Program boards link specific workflows

A program board SHALL link specific workflows from active candidate boards: a team board offers
its initiatives flow and every cards flow it carries, while another program board offers its
initiatives flow. A board may link several workflows from the same board, never the same workflow
twice, and the aggregation graph stays acyclic. Existing links to a board SHALL read as links to
that board's initiatives flow, and deleting a board or a linked flow SHALL remove its links.

#### Scenario: Choosing a team workflow

- **WHEN** a person links a team board's cards workflow to a program board
- **THEN** the link names that board and that cards flow
- **AND** the same board's initiatives flow remains separately linkable

#### Scenario: Duplicate and cyclic links

- **WHEN** a person tries to link the same workflow twice or link a board beneath its own descendant
- **THEN** the link is refused

#### Scenario: Removing linked work

- **WHEN** a linked flow or its board is removed
- **THEN** links to it are removed with it

### Requirement: Portfolio boards link no workflows and read only mapped initiatives

A portfolio board SHALL NOT link or store workflows; attempts to link one, including a portfolio
as a source, SHALL be refused. Its Board settings SHALL offer **General** only. Stale portfolio
links SHALL be dropped from legacy state, workspace imports and server reads. A portfolio's
initiative population SHALL be only the root initiatives mapped to an objective, wherever they
live.

#### Scenario: Portfolio settings and linking

- **WHEN** a person opens Board settings on a portfolio
- **THEN** General is the only tab and no Linked workflows section appears
- **WHEN** the store or domain tries to link a workflow to a portfolio
- **THEN** it is refused and the board keeps no links
- **WHEN** an old save or server row carries a portfolio workflow link
- **THEN** the link is ignored or removed

#### Scenario: Portfolio reads objective attributions only

- **WHEN** a root initiative is mapped to an objective
- **THEN** the portfolio reads it wherever it is placed
- **WHEN** a root initiative is unmapped, even on a board that was previously linked
- **THEN** the portfolio does not read it

### Requirement: Linked workflows draw their own bands

A linked workflow SHALL appear as its own band on the program board. An initiatives flow SHALL draw
the initiative summary read-only; a cards flow SHALL draw its lanes and cards as an editable cards
workflow under the owning board's WIP policy and exit criteria. Its band SHALL name its board and
workflow, keep an **Open board** action, offer unlinking in Edit layout, and open a card from the
band read-only until it opens on its owning board.

#### Scenario: A linked cards workflow

- **WHEN** a program board links a team's cards workflow
- **THEN** its band shows that workflow's lanes and cards, not the board's initiatives or other cards flows
- **AND** cards can be moved and added from the band under the owning board's rules
- **AND** a card opened from the band is read-only until it opens on its owning board
- **AND** the band names the board and the cards flow

#### Scenario: Editing a linked cards workflow's design

- **WHEN** a person enters Edit layout on the program board
- **THEN** the linked cards band offers its workflow appearance and lane design controls
- **AND** saving updates the workflow on its owning board

#### Scenario: Unlinking a workflow

- **WHEN** a person unlinks one workflow in Edit layout
- **THEN** only that workflow's band is removed

### Requirement: Program boards manage linked workflows

The **Linked workflows** section header SHALL state how many workflows roll up there, with one
band per linked workflow. Its link action SHALL open a two-step searchable picker: choose a
candidate board first, then one of that board's remaining linkable workflows, with a back control.
The Boards tab in Board settings SHALL list linked and candidate workflows and offer the same link
and unlink actions.

#### Scenario: Linking from the picker

- **WHEN** a person in Edit layout presses **Link a workflow**, chooses a board and then chooses one of its workflows
- **THEN** a band for that workflow appears and the picker closes
- **AND** the workflow step offers only the chosen board's remaining linkable workflows
- **AND** a back control returns to the board step

#### Scenario: Toggling from Board settings

- **WHEN** a person checks or unchecks a workflow on the Boards tab
- **THEN** that workflow is linked or unlinked without disturbing the board's other workflow links

### Requirement: Cards can be filtered by last updated

Card filters SHALL offer **Last updated** choices of Any time, 7+ days old, 14+ days old and 30+
days old, matching cards last changed at least that many whole days ago. It SHALL count as one
active filter, compose with others, survive a saved view and read from `?filters=updated:<days>`.
The Search block SHALL offer the same **Last updated** choice. A card with no usable update stamp
SHALL not match an active updated filter.

#### Scenario: A card's update age

- **WHEN** a card was last changed 10 days ago
- **THEN** it matches 7+ days old and does not match 14+ days old
- **AND** a card changed 3 days ago matches only Any time
- **AND** a card changed exactly 7 days ago matches 7+ days old
- **AND** a card created earlier but changed 3 days ago does not match 7+ days old

#### Scenario: A saved or linked updated filter

- **WHEN** a filter set with 7+ days old is saved or supplied as `?filters=updated:7`
- **THEN** the same active filters and matching cards are read back

#### Scenario: A card without a usable update stamp

- **WHEN** an active updated filter is applied to a card whose update stamp is not a usable time
- **THEN** that card does not match

#### Scenario: The Search view's Last updated field

- **WHEN** a person chooses a Last updated value in the board Search filter block
- **THEN** it applies the same last-updated filter and counts it with the other active filters

#### Scenario: A card's last change is the latest recorded update

- **WHEN** a card was created earlier but edited, moved or noted within the week
- **THEN** its last change is that recent update
- **AND** a card written before the update stamp existed reads its newest history entry, resolution,
  filing or creation day

### Requirement: Overview opens with a collapsed Details summary

The card drawer's **Overview** SHALL open with its properties folded into a native **Details**
disclosure above Description, Sub-tasks, Exit criteria and Files. The disclosure SHALL read
**Expand** when closed and **Collapse** when open, and keep one width for both labels. The blocked
callout and warning sections SHALL stay above the Details card.

#### Scenario: A card opened on Overview

- **WHEN** a person opens a card in the side drawer on Overview
- **THEN** the Details summary is visible and the full properties fields are hidden
- **AND** Description and the work sections follow directly below the Details card

#### Scenario: An initiative and an archived card

- **WHEN** an initiative or archived card is read on Overview
- **THEN** its summary is collapsed by default with the same control

### Requirement: The Details summary shows populated facts only

The collapsed summary SHALL show **Status & column** (or **Status** where there is no column),
**Priority**, **Type** for a card (with its mark, or bare **None**), **Category** for an initiative
when set, **Parent**, **People**, and **Tags**, **Target start**, **Target end**, **Due** and
**External link** when set. It SHALL NOT show **Created by**. Empty optional fields SHALL stay in
the expanded properties grid rather than appearing in the summary.

#### Scenario: A card with summary facts

- **WHEN** a card has status, priority, a type, a parent, people, tags, dates, a link or a creator
- **THEN** each populated fact except the creator appears in the summary with its label and value
- **WHEN** an optional fact is cleared
- **THEN** its summary row disappears while the field remains in the expanded properties grid

#### Scenario: A card with no assignees

- **WHEN** an unassigned card has a recorded creator
- **THEN** the collapsed summary shows no People row and no creator name or **Created by** row

#### Scenario: A typed card and a card with no type

- **WHEN** a person reads a typed card's collapsed summary
- **THEN** **Type** shows the type's name with its icon or swatch in the type's colour
- **WHEN** the card has type None
- **THEN** **Type** shows bare **None** with no mark

#### Scenario: An initiative summary

- **WHEN** a person reads an initiative's collapsed summary
- **THEN** no Type row is drawn and its **Category** appears when set

### Requirement: The Details control expands the existing properties in place

Activating the Details summary SHALL hide the read-only summary facts and replace them with the
editable version of the same facts, any unset optional fields and the read-only **Created by**
record. The editable fields SHALL keep the summary's order and labels, with **Status & column** as
one field. Activating it again SHALL hide the fields and restore the summary facts and **Expand**
control.

#### Scenario: Expanding and collapsing the fields

- **WHEN** the person activates the Details summary
- **THEN** the control reads Collapse, the read-only summary facts are hidden, and the editable fields appear in the same order and grouping alongside the read-only **Created by** field
- **AND** activating it again hides the fields, restores Expand, and shows the summary facts again
- **AND** the toggle keeps the same width and height across both labels

#### Scenario: No duplicate read-only facts while editing

- **WHEN** Details is expanded on a card with a parent, people, tags or dates
- **THEN** each populated fact appears once as its editable field in the summary's order
- **AND** unset optional fields appear once as additional editable fields
- **AND** the read-only **Created by** record appears once in the fields grid
- **AND** no read-only summary facts remain visible above them

### Requirement: Clicking the board dismisses any open board side drawer

On a wide board, pressing the board's empty ground SHALL dismiss whichever board side drawer is
open — a card, **Card filters** or **Board activity** — just as it dismisses an open card. A press
inside the drawer or on a control that opens its own panel SHALL NOT dismiss it. On a handheld
screen the panel covers the board and closes from its own Close control.

#### Scenario: A filter drawer open on a wide board

- **WHEN** a person clicks an empty part of the board while Card filters is open
- **THEN** the Card filters drawer closes and its Filters control reads collapsed

#### Scenario: An activity drawer open on a wide board

- **WHEN** a person clicks an empty part of the board while Board activity is open
- **THEN** the Board activity drawer closes and its Activity control reads unpressed

#### Scenario: Pressing inside a drawer

- **WHEN** a person presses content inside Card filters, Board activity or a card drawer
- **THEN** that drawer stays open

### Requirement: An active card filter shows a centered floating notice on the board

While a card filter is active on a team board and the filter drawer is closed, a floating notice
centered at the top of the board SHALL say **Filters active**, state how many cards are shown
against the board's live cards (and the dimmed count in Dim mode), and offer **Clear filters**. It
SHALL stay visible while the drawer is closed, hide while the filter drawer is open, and disappear
when the filter is cleared; with no active filter it SHALL NOT appear.

#### Scenario: Filtering with the drawer closed

- **WHEN** a person applies a card filter and closes the filter drawer
- **THEN** the floating **Filters active** notice stays over the board
- **AND** it is centered horizontally at the top of the board
- **AND** it names the shown count against the board's total cards, and the dimmed count in Dim
  mode

#### Scenario: The drawer is open

- **WHEN** a person opens the Card filters drawer while a filter is active
- **THEN** the floating notice is hidden, leaving the drawer's active-filter bar as the single count
- **AND** closing the drawer shows the notice again

#### Scenario: Switching to Hide

- **WHEN** the person switches the filter mode to **Hide**
- **THEN** the notice states the shown count alone, without the dimmed suffix

#### Scenario: Clearing from the notice

- **WHEN** the person presses **Clear filters** in the notice
- **THEN** the filters are cleared, the notice disappears, and the board shows every card

#### Scenario: A phone touch target

- **WHEN** the notice is shown on a phone
- **THEN** its Clear control is at least 44 px tall and wide

### Requirement: The secondary bar offers only the Filters control

The board's secondary bar SHALL offer **Filters** as one button that opens the Card filters
drawer, with no count badge and no Clear filters button when a filter is active. Clearing lives in
the floating **Filters active** notice and, on a handheld screen, the Board actions sheet.

#### Scenario: Applying a filter

- **WHEN** a person applies a card filter and closes the drawer
- **THEN** no Clear filters button appears in the secondary bar
- **AND** the Filters button keeps its position
- **AND** the floating notice appears centered at the top of the board with Clear filters

#### Scenario: Clearing from the top-centre notice

- **WHEN** the person presses Clear filters in the notice
- **THEN** the filters are cleared, the notice disappears, and the board shows every card

### Requirement: The Details summary shows the date beside a relative due reading

In the card drawer's collapsed **Details** summary, the **Due** fact SHALL show the absolute due
date alongside its due chip whenever the chip reads a relative day — overdue, due today or due in
N days. A chip that already names the date SHALL NOT be paired with a duplicate. An overdue card
SHALL show both the date and how many days overdue it is.

#### Scenario: An overdue card in the summary

- **WHEN** a card's due date has passed and its Details summary is collapsed
- **THEN** the Due fact shows the date and the chip saying how many days overdue it is

#### Scenario: A due-soon card in the summary

- **WHEN** the due chip reads Due today or Due in N days
- **THEN** the Due fact also shows the absolute due date

#### Scenario: A later due date in the summary

- **WHEN** the due chip already reads Due followed by the date
- **THEN** no second date is shown beside it

### Requirement: Split containers read as groups and only leaf cells take drops

In a cards flow, every top-level column header SHALL wear its stage tint, whether a leaf or a split container. Nested leaf cells SHALL keep the solid cell header; every split container header, top-level or nested, SHALL share the stage header tint and carry a columns/rows glyph. Split container headers SHALL show a no-drop cursor, offer no gap and refuse release during a drag; leaf cells at any depth SHALL accept the drop without a dashed outline.

#### Scenario: Telling split containers from target cells

- **WHEN** a board has top-level leaf and split columns, and a split inside a column
- **THEN** every top-level column header wears its own stage tint
- **AND** nested containers share that same stage tint with a layout glyph while nested leaf cells keep solid headers

#### Scenario: Dragging over containers and cells

- **WHEN** a card is dragged over a split container header and then over a leaf cell
- **THEN** the container header shows a no-drop cursor and no insertion gap and refuses the release
- **AND** the leaf cell shows no dashed outline and accepts the drop

### Requirement: Built-in starter templates cover work beyond software

The app SHALL ship **Marketing**, **Sales Pipeline**, **Hiring** and **Onboarding** team templates
alongside the software designs. Each SHALL have one cards flow named for its work, the four typed
top-level columns, and cells and lane notes for its own stages. Existing workspaces SHALL gain
missing built-ins through migration without duplicating them.

#### Scenario: The Templates tab

- **WHEN** a person opens the Templates tab
- **THEN** Marketing, Sales Pipeline, Hiring and Onboarding are offered with the other built-ins

#### Scenario: Using one

- **WHEN** a person makes a board from the Marketing template
- **THEN** the board has a Campaigns flow with its typed columns and the Marketing cells

#### Scenario: An existing workspace

- **WHEN** old state that predates these templates is loaded
- **THEN** the four templates are added once and later loads do not duplicate them

### Requirement: A saved external link sits at the right of the card footer

On regular **Full** cards and wide initiative cards, a saved external link SHALL sit at the right side of the footer band beside the people avatars, while due date, lane age, **Done** and warnings stay on the left. A card without a valid address SHALL draw no link chip.

#### Scenario: A regular Full card with a link

- **WHEN** a regular Full card has a saved external link and people
- **THEN** the link chip sits on the right of the footer band, beside the people
- **AND** the due date, lane age and Done stamp remain on the left

#### Scenario: A wide initiative with a link

- **WHEN** a wide initiative card at Full has a saved external link
- **THEN** its link chip sits at the right of the footer band beside its people

#### Scenario: No saved link

- **WHEN** a card has no usable external address
- **THEN** no link chip is drawn

### Requirement: A selected card is unmistakable on the board

A selected card SHALL wear a layered indigo frame above its header and footer with a faint indigo wash and a deeper shadow; the 3px type cap beneath SHALL use the frame indigo so no type-colour sliver shows. The frame SHALL have no inner surface hairline, and selection SHALL NOT add a check marker or other element to the card's header strip. The frame SHALL stay inside the card, distinct from multi-select, focus and drop-target rings.

#### Scenario: Selecting a typed card

- **WHEN** a person selects a regular Full or Summary card
- **THEN** the layered indigo frame overlays the header, body and footer without being cut off
- **AND** no inner surface hairline sits inside the frame
- **AND** the 3px type cap beneath the frame takes the frame indigo, so no type-colour sliver shows
- **AND** no check marker or extra header element appears, so the type icon and label keep their places

#### Scenario: Another card selection state

- **WHEN** a card is boundary-highlighted, part of a multi-select group or a drop target
- **THEN** its existing slate outline, multi-select outline or drop-target ring is unchanged

### Requirement: An active saved view is marked and cleared without deleting it

A saved view matching the active filters and the board reading choices it carries SHALL be
highlighted with a check mark and an **Active** label. The drawer's active-filter bar SHALL offer
**Clear filters**, which deactivates the filters without deleting the saved entry. Deleting a saved
view SHALL use a delete-labelled trash control and confirmation: deleting the active saved view
clears active filters; deleting an inactive one leaves them unchanged.

#### Scenario: A saved view is active

- **WHEN** a person applies a saved view
- **THEN** its row is highlighted with a check and **Active** label
- **AND** the active-filter bar names the saved view and offers **Clear filters**

#### Scenario: A reading choice change leaves the saved view

- **WHEN** the filters still match a saved view but its card detail, sort, grouping, density or filter mode differs from the live board
- **THEN** the saved row is no longer marked **Active**
- **AND** the active-filter bar reads **Filters active** while filters remain active

#### Scenario: Clearing the active saved view

- **WHEN** the person presses **Clear filters** in the active-filter bar
- **THEN** the filters are cleared while the saved view stays in the list
- **AND** the row is no longer marked **Active** and the bar disappears

#### Scenario: Deleting a saved view

- **WHEN** the person presses the trash control for the active saved view and confirms
- **THEN** the confirmation names the saved view and says the active filters will be cleared
- **AND** confirming deletes the saved view and clears the active filters
- **AND** cancelling keeps both the saved view and the active filters

#### Scenario: Deleting an inactive saved view

- **WHEN** the person confirms deletion of a saved view that does not match the active filters and layout
- **THEN** the confirmation names the saved view and says active filters stay as they are
- **AND** confirming deletes it and leaves the active filters unchanged

### Requirement: Saving a view asks for a name after Save is chosen

In the Card filters drawer and the board Search view's saved-views list, the name field SHALL NOT
be drawn until **Save current view** is pressed. Pressing it SHALL reveal the name field with
**Save** and **Cancel**. **Save** SHALL stay disabled until a name is entered and a filter is
active.

#### Scenario: Naming a saved view

- **WHEN** a person with an active filter presses **Save current view**
- **THEN** the Name this view field, Save and Cancel appear, and the field takes focus

#### Scenario: Cancelling the name

- **WHEN** the person presses Cancel
- **THEN** the name clears and the field disappears without saving

#### Scenario: Nothing active to save

- **WHEN** no filter is active
- **THEN** Save current view is disabled and no name field is shown

### Requirement: Saved views keep the current text filter

A saved view SHALL store the current text filter alongside its property filters and board reading
choices: the Text field in the Card filters drawer and the Search query in the board Search view. A
text-only filter SHALL be savable. Applying a saved view in Search SHALL restore its stored text into
the Search box, or clear the box when it has none, and the drawer SHALL restore its Text field.

#### Scenario: Saving from Search

- **WHEN** a person types a Search query and saves the current view
- **THEN** the saved view keeps both the query text, the chosen property filters and the live board reading choices

#### Scenario: Applying a saved text view

- **WHEN** a person applies that saved view from the Search view
- **THEN** the Search box shows the saved text again and the matching results narrow
- **AND** the saved view appears in the drawer and restores its Text field when applied there

#### Scenario: Saving only text

- **WHEN** a Search query or Text field has words but no property filter is chosen
- **THEN** Save current view is enabled and the text alone is saved

### Requirement: A saved view can be updated in place

Every saved-view row in the Card filters drawer and the board Search view SHALL offer an **Update
saved view** control. Pressing it SHALL replace that saved view's property filters, text, reading
choices and filter mode with the current live view — the Search query when updated from Search —
preserving its name, id and board scope. It SHALL be disabled when no filter is active.

#### Scenario: Updating a saved view

- **WHEN** a person applies a saved view, changes its filters, Search text or reading choices, and presses its Update control
- **THEN** the saved entry keeps its name but stores the changed view
- **AND** it is marked active with the current view

#### Scenario: Updating with nothing active

- **WHEN** no filter is active
- **THEN** the Update controls are disabled

### Requirement: Saved views show matching card counts

Every saved-view row in the Card filters drawer SHALL show how many cards on the active board match
that saved view's own text and property filters. The count SHALL be independent of the currently
active filters and reading choices, update when the board's work or the saved view changes, and show
0 when nothing matches.

#### Scenario: Reading a saved view's count

- **WHEN** a person saves a view in the Card filters drawer
- **THEN** its row shows how many cards on this board that saved view matches
- **AND** changing the live filters or reading choices does not change the saved view's count

#### Scenario: A saved view matches nothing

- **WHEN** a saved view's own filters match no cards on the board
- **THEN** its row shows 0

#### Scenario: Updating a saved view

- **WHEN** a saved view is updated or the board's work changes
- **THEN** its row shows the updated matching count

### Requirement: Quick filters toggle their facet additively

The Card filters drawer SHALL offer five quick-filter chips — **My items**, **Urgent**, **Blocked**,
**Due soon** and **Unassigned** — in one labelled **Quick filters** group. Each chip SHALL show its
pressed state, reflect and toggle its corresponding regular filter facet, and leave every other
active filter alone. **My items** SHALL require the current person; without one it SHALL stay
disabled and say that the current person must be set.

#### Scenario: Combining quick filters

- **WHEN** a person presses **Blocked**, **Urgent** and **Unassigned**
- **THEN** each chip is pressed and its regular filter is active
- **AND** pressing **Urgent** again removes only Urgent while Blocked and Unassigned stay active

#### Scenario: My items adds the current person

- **WHEN** a current person is known and an active priority filter exists, and the person presses **My items**
- **THEN** the current person joins the assignee filter union and the priority filter stays active
- **AND** pressing **My items** again removes only that person

#### Scenario: No current person

- **WHEN** no current person is known in this workspace
- **THEN** **My items** is disabled and an explanation says to set who you are

### Requirement: The Card filters drawer offers per-board reading controls

The Card filters drawer SHALL offer **Card detail**, **Sort cards**, **Group cards** and
**Density** controls for the active board beside **Filter mode**. The choices SHALL persist in this
browser per board, change only drawing and ordering, and leave placement, rollup, WIP, exit
criteria, dependencies and warnings unchanged. During **Edit layout** the detail control SHALL be
disabled while the board draws Full.

#### Scenario: Changing a board's reading

- **WHEN** a person chooses Summary, Priority sort, Card type grouping or Compact density
- **THEN** the board and controls show those choices
- **AND** reloading the browser keeps them for that board
- **AND** status, counts, warnings and placement do not change

#### Scenario: Reading controls and edit layout

- **WHEN** a person enters **Edit layout** while Summary detail was stored
- **THEN** the board draws Full cards and the detail control is disabled
- **AND** leaving edit mode restores Summary

### Requirement: Cards sort and group inside each lane

Manual order SHALL keep each lane's own rank order, and the other sorts SHALL put ties in lane
order. Each grouped section SHALL show its label and count with its cards in the chosen sort order.
Sorting and grouping SHALL be display only and SHALL NOT alter drag, drop or opening a card.

#### Scenario: Sorting within a lane

- **WHEN** a lane is read with Priority, Due date, Recently updated, Newest created or Title sort
- **THEN** its cards follow that order and ties keep lane order
- **AND** undated or unprioritised cards sit after the sorted cards where that order says so

#### Scenario: Grouping within a lane

- **WHEN** grouping is Priority or Card type
- **THEN** each lane draws labelled sections in the stated group order with a count
- **AND** each section's cards follow the chosen sort order
- **AND** dragging, dropping and opening a card still work

### Requirement: Compact density tightens board spacing

Choosing **Compact** density SHALL tighten the board's card padding, card gaps, lane and flow
headers, cell floors and compact row height through its spacing tokens without changing any card's
fields, state or derived reading. **Comfortable** SHALL restore the standard spacing.

#### Scenario: Compact board density

- **WHEN** density is Compact
- **THEN** the board's card padding and gaps step down from the comfortable values
- **AND** switching back to Comfortable restores them

### Requirement: Saved views remember board reading choices and filter mode

Saving a view SHALL store the live filters, text, card detail, sort, grouping, density and filter
mode, and applying it SHALL restore all of those choices. A legacy saved entry without reading
choices SHALL remain usable, match under any layout and leave the reading choices untouched when
applied. Persisted state from before the reading maps existed SHALL open on the defaults and drop
unknown stored choices.

#### Scenario: Saving and restoring a full view

- **WHEN** a person sets filters, Summary detail, Priority sort, Card type grouping, Compact density and Hide mode, saves it, changes the board, and applies the saved view
- **THEN** the filters and every reading choice return to what was saved
- **AND** the saved row is marked **Active**

#### Scenario: A legacy filter-only saved entry

- **WHEN** a saved entry stored before reading choices existed is applied under a non-default layout
- **THEN** its filters apply and the board keeps its current reading choices

### Requirement: Shared view links recreate a view without saved entries

Every saved-view row SHALL offer a share control, and the drawer and Search SHALL offer **Copy link
to this view**. A link SHALL carry the board place and a self-contained URL-safe snapshot of the
view's filters and reading choices. Opening it in a browser with no saved entries SHALL open that
board and apply the snapshot; the token SHALL then be normalised out of the canonical URL. Saved
views and links SHALL stay this browser's own; role-scoped server shared views are out of scope.

#### Scenario: Copying a saved view link

- **WHEN** a person presses **Copy link to saved view** or **Copy link to this view**
- **THEN** the clipboard receives a link naming the board and containing a `viewState` snapshot
- **AND** the surface says **Link copied**

#### Scenario: Opening a shared view elsewhere

- **WHEN** another browser with no saved views opens that link
- **THEN** the board opens with the snapshot's filters, detail, sort, grouping, density and filter mode applied
- **AND** the URL no longer carries the `viewState` token

#### Scenario: A malformed snapshot

- **WHEN** a link carries a truncated or unknown view snapshot
- **THEN** the link's board still opens and the snapshot is ignored rather than partly applied

### Requirement: Program board settings omit WIP limit enforcement

Board settings on a program board SHALL NOT draw the **WIP limit enforcement** control on
**General**. The program board's template, title, description and **Boards** tab SHALL remain.
Team boards SHALL keep the control. Setting a WIP policy on a non-team board SHALL be refused,
because a program board's linked cards bands follow their owning board's policy.

#### Scenario: Opening Board settings on a program board

- **WHEN** a person opens Board settings on a program board
- **THEN** the General tab holds the title, description and template
- **AND** no WIP limit enforcement select is drawn
- **AND** the Boards tab still lists linked workflows

#### Scenario: A team board keeps its WIP policy control

- **WHEN** a person opens Board settings on a team board
- **THEN** the General tab offers **WIP limit enforcement**
- **AND** the store accepts a policy change for the team board

#### Scenario: A program board refuses a WIP policy write

- **WHEN** the store is asked to set WIP enforcement on a program board
- **THEN** the board keeps its previous value

### Requirement: A drawer opened off the card's page says where it lives

When a card is opened on another board, or away from a board view, the drawer SHALL show a
full-width notice under the title on every tab with a bold line naming the card's board, short
detail copy, and an **Open on <board>** control carrying an external-link icon. The utility row
SHALL NOT repeat the board link or draw an Open on board button. A card opened from its own
board's **Timeline** is on the board being read, so it SHALL show no off-board notice and remains
editable.

#### Scenario: A card from another board

- **WHEN** a person opens a card on Team Nova while viewing Team Atlas
- **THEN** the notice names Team Nova and offers Open on Team Nova with an external-link icon
- **AND** its Open on control opens the card there

#### Scenario: A card opened away from a board

- **WHEN** a person opens a card while viewing a non-board view
- **THEN** the notice names its board and offers Open on that board
- **AND** its Open on control opens the card on that board

#### Scenario: A card opened from its own board's Timeline

- **WHEN** a person opens a Team Atlas card while viewing Team Atlas's Timeline
- **THEN** no off-board notice appears
- **AND** the card's fields remain editable

#### Scenario: A card from another board opened on a Timeline

- **WHEN** a person opens a Team Nova card while viewing Team Atlas's Timeline
- **THEN** the off-board notice names Team Nova and marks the card read-only
- **AND** the card opens on Team Nova to edit

### Requirement: Connections away from a board opens the card's board

For a connected card whose own board is the selected board, away from a board surface, activating
**Connections** SHALL open that board in the board view with the drawer still open, scope the lens
there and name that board in the tooltip.

#### Scenario: Connections away from a board

- **WHEN** a person opens Connections on a Team Atlas card while viewing the dashboard with Team Atlas selected
- **THEN** Team Atlas opens in the board view with the drawer still open and the lens scoped there

### Requirement: Off-board notice copy matches how the card reaches the view

The off-board notice detail SHALL adapt to how the card reaches the drawer: linked workflow,
external dependencies band, not shown on the current board, or away from a board. When the card's
own board differs, it SHALL show a Read-only lock badge and say to open it on that board to edit;
away on its own selected board it SHALL say edits still change the card. The card's own board's
**Timeline** SHALL show no notice, and it SHALL NOT say "Viewed from".

#### Scenario: A card shown in a program linked workflow

- **WHEN** a person opens a Team Nova card from a linked workflow on the Product Delivery program board
- **THEN** the notice shows a Read-only badge with a lock icon
- **AND** the detail says the card is shown here in a linked workflow on Product Delivery and to open it on Team Nova to edit

#### Scenario: A card in the external dependencies band

- **WHEN** a person opens Team Nova's Identity platform from Team Atlas's external dependencies band
- **THEN** the notice shows a Read-only badge with a lock icon
- **AND** the detail says it is shown here as an external dependency on Team Atlas and to open it on Team Nova to edit

#### Scenario: A card the current board does not show

- **WHEN** a person opens a Team Nova card on Team Atlas outside a linked workflow or the boundary band
- **THEN** the notice shows a Read-only badge with a lock icon
- **AND** the detail says the card is not shown on Team Atlas and to open it on Team Nova to edit

#### Scenario: A card opened away from a board

- **WHEN** a person opens a Team Nova card while viewing a non-board view with Team Atlas selected
- **THEN** the notice shows a Read-only badge with a lock icon
- **AND** the detail says the card was opened away from a board and to open it on Team Nova to edit

#### Scenario: A card opened away from its own selected board

- **WHEN** a person opens a Team Atlas card while viewing the dashboard with Team Atlas selected
- **THEN** the notice shows no Read-only badge
- **AND** the detail says the card was opened away from a board and edits here still change the card

#### Scenario: A card on its own board's Timeline

- **WHEN** a person opens a Team Atlas card on Team Atlas's Timeline
- **THEN** no off-board notice is shown and the card stays editable

### Requirement: A card that lives on another board is read-only in the drawer

When a card's own board differs from the board in front of the reader, its drawer SHALL be
read-only until the card opens on that own board: editing controls, comments composing, More edits,
Mark blocked and Connections are unavailable and no lease is taken. The notice SHALL show a
Read-only badge with a lock icon and say to open the card on its own board to edit.

#### Scenario: A Team Nova card opened on Team Atlas

- **WHEN** a person opens a Team Nova card while viewing Team Atlas
- **THEN** its title and fields are disabled, Mark blocked and More are absent and the comment composer is absent
- **AND** the notice shows a lock-marked Read-only badge and says to open it on Team Nova to edit

#### Scenario: Opening the card on its own board

- **WHEN** a person presses Open on Team Nova from the notice
- **THEN** Team Nova opens with the card's drawer editable and its Connections button available

#### Scenario: A program linked-workflow card

- **WHEN** a person opens a card from a linked cards band on a program board
- **THEN** its drawer is read-only until it opens on its owning board
- **AND** moving and adding cards from the band stays available

#### Scenario: A card away from a board on its own selected board

- **WHEN** a person opens a Team Atlas card from the dashboard with Team Atlas selected
- **THEN** its drawer stays editable

### Requirement: Every flow has its family's fixed stages

Every Team or Program board SHALL have one discovery flow with the three fixed stages Ideas, Explore and Ready to commit, and delivery flows with the three fixed stages Committed, In progress and Done. A split SHALL refine a stage into cells without adding another top-level stage; top-level stages cannot be added or removed.

#### Scenario: A delivery stage is split

- **WHEN** a team splits In progress into Dev and Test
- **THEN** both cells still read as In progress
- **AND** the board still has one In progress column

#### Scenario: The top-level stages cannot be added or removed

- **WHEN** a person edits a board's flows
- **THEN** each flow keeps its family's fixed stage columns
- **AND** refinement happens by splitting a column

#### Scenario: Backlog is not a delivery stage

- **WHEN** a person reads a board's delivery flows
- **THEN** they show Committed, In progress and Done
- **AND** no delivery flow has a Backlog stage

### Requirement: Initiatives workflow columns wear a slightly darker tint

A board's own initiatives workflow SHALL wear a slightly darker stage tint on header and background than the cards flows, in both themes. On a program board, its linked workflows — linked initiatives and linked cards alike — SHALL keep the lighter cards-flow stage columns. The own workflow header shelf stays neutral; counts, controls, placements, filters, rollups and metrics SHALL be unchanged.

#### Scenario: In Progress columns read apart

- **WHEN** a team board renders its initiatives flow above a cards flow
- **THEN** the initiatives In Progress column header and background are darker than the cards In Progress column header and background
- **AND** both workflow headers keep the neutral shelf

#### Scenario: A program board's initiative row

- **WHEN** a program board renders its own and linked initiatives workflows
- **THEN** its own initiatives columns wear the deeper stage header and background tint
- **AND** linked initiatives and linked cards bands use the lighter cards-flow columns

#### Scenario: Dark theme keeps the separation

- **WHEN** the dark theme is drawn
- **THEN** the own initiatives column header and background still read darker than the cards column
- **AND** the column name, count and controls remain readable

### Requirement: Initiative card progress draws one discrete bar per delivery item

At **Full** and **Summary** detail, an initiative card SHALL draw one equal, separated dash per delivery item below it, grouped Done → In Progress → Committed (and legacy Backlog) in the unified stage palette. The dashes SHALL keep the title, accessible label, percentage and done/total count of the continuous bar. The drawer's **Progress below** and other readings SHALL keep the continuous stage-share bar. An initiative with no delivery leaves SHALL draw neither.

#### Scenario: An initiative card with four delivery items

- **WHEN** an initiative card shows four delivery items with none done, two In Progress and two Committed
- **THEN** its card face shows four equal separated dashes: two indigo, then two slate
- **AND** its accessible label reads `0 of 4 items done — 0 done, 2 in progress, 2 committed`
- **AND** Summary shows the same four dashes beside the percentage

#### Scenario: The detailed drawer reading

- **WHEN** the person opens the initiative's Relationships tab
- **THEN** Progress below keeps the continuous stage-share bar over the same counts
- **AND** the accessible counts still name how many items the initiative holds

#### Scenario: An empty initiative

- **WHEN** an initiative has no delivery leaves below it
- **THEN** it draws no dashes, no bar and no percentage

### Requirement: The wide top bar groups secondary views in a Views menu

On a wide board, the top bar SHALL keep the Discovery/Delivery segmented toggle and place the other views in one **Views** menu grouped Analyze (Dashboard, Timeline, Planning, Flow) and Explore (Work map, Archive, Search); a single secondary view such as portfolio Search stays direct. The trigger SHALL show the active view's icon and label (or Views), and the menu SHALL use `menuitemradio` choices, close on Escape, outside press, scroll or resize, and move focus with arrow keys.

#### Scenario: Opening the Views menu

- **WHEN** a person opens the Views menu on a team board
- **THEN** Analyze and Explore headings precede their respective views
- **AND** the active view is checked and named by the trigger

#### Scenario: Choosing a view

- **WHEN** the person chooses Work map
- **THEN** the URL and board switch to Work map
- **AND** the trigger shows Work map's icon and label

#### Scenario: Dismissing the menu

- **WHEN** the person presses Escape, clicks outside, scrolls or resizes
- **THEN** the Views menu closes and focus returns to its trigger where appropriate

### Requirement: A program board's own initiatives workflow is the primary band

On a program board, the board's own **Initiatives workflow** SHALL be the primary band with a sky-tinted shell and header, larger sticky heading and existing description. **Linked workflows** SHALL sit below under a quiet uppercase heading and count inside an inset slate group; each linked band, initiatives or cards, SHALL use a compact non-sticky neutral shelf with its board/workflow name, **Open board** and Edit-layout unlink actions, and the lighter cards-flow stage columns.

#### Scenario: Reading a program board

- **WHEN** a person opens a program board with linked workflows
- **THEN** its own Initiatives workflow leads with the sky-tinted primary shell and larger sticky heading
- **AND** Linked workflows sits below under the quiet uppercase heading with its workflow count

#### Scenario: Linked initiatives and cards bands

- **WHEN** the program links an initiatives workflow and a cards workflow
- **THEN** both linked bands use compact, non-sticky neutral shelves and the lighter cards-flow column tints
- **AND** each still names its board and workflow and keeps Open board

### Requirement: Board categories and labels are workspace vocabulary

Workspace vocabulary SHALL carry ordered BoardCategory (id, name) and BoardLabel (id, name, color)
lists, including built-in General (general) first, which SHALL never be renamed or deleted and
which no other category SHALL shadow. Each board SHALL carry one live category and deduped label
ids. Missing or unknown categories SHALL read as General; unknown labels SHALL be ignored. Deleting
another category moves its boards to General; deleting a label removes it from boards.

#### Scenario: Assigning and deleting

- **WHEN** a board is placed in Engineering and two labels, then Engineering is deleted
- **THEN** the board reads as General while both labels remain
- **WHEN** one of those labels is deleted
- **THEN** the board no longer carries it and its other label remains

#### Scenario: General cannot be removed

- **WHEN** a person or document tries to rename or delete General, or omits General from the vocabulary
- **THEN** the rename or delete is refused and a vocabulary document without General is rejected

#### Scenario: Old state, export and import

- **WHEN** a workspace saved before General is loaded, exported or imported
- **THEN** General exists first and every board has a live category assignment under General where none existed
- **AND** current workspaces round-trip General and every board assignment

#### Scenario: Stale references

- **WHEN** a board names a category or label that no longer exists
- **THEN** the category reads as General and the unknown label is ignored rather than breaking the board

### Requirement: Archived boards are fully read-only

An archived board SHALL remain readable and live under its category's archived-board view. While
archived, its properties, settings, flows, lanes, placements, cards, comments, attachments,
relationships and objective editing SHALL be read-only: the interface SHALL not offer edits, the
store SHALL refuse them and the server SHALL refuse them with `409 board_archived`. Unarchiving
SHALL be the only write and MAY restore editing, but SHALL NOT bundle other changes.

#### Scenario: Editing an archived board

- **WHEN** a person opens an archived board from its category's archived view
- **THEN** the board shows an archived, read-only state with an Unarchive action
- **AND** create, edit-layout, board settings, resize/drag, card menu and card/drawer edits are not offered
- **AND** a direct store or server attempt to rename, redesign, add or move a card, or change its settings is refused

#### Scenario: Editing a card inside an archived board

- **WHEN** a person opens a card placed on an archived board
- **THEN** the drawer is read-only and explains the board is archived
- **AND** content edits, comments, checklist and criteria changes, moves, archiving/deleting, attachments and relationship changes are refused

#### Scenario: Unarchiving restores editing

- **WHEN** a person with board management permission unarchives the board
- **THEN** it returns to its category's live list and its settings, design and cards become editable again
- **AND** an unarchive request that also changes other board properties, flows, lanes or placements is refused

### Requirement: The Views menu uses each view's own colour

The wide top bar's **Views** menu SHALL show each view's icon in that view's colour, and the active
choice SHALL wear that view's colour tint rather than a shared indigo.

#### Scenario: Opening the Views menu

- **WHEN** a person opens the Views menu
- **THEN** Dashboard, Timeline, Planning, Flow, Work map, Archive and Search each show their own icon colour

#### Scenario: Reading the active view in the menu

- **WHEN** Work map is the active view and its row is shown in the menu
- **THEN** that row wears Work map's cyan tint and text, with the check inheriting that colour

### Requirement: Board create buttons keep an open drawer and act on click

With a board side drawer open, pressing an embedded **Add card**, **Add option** or **Add
initiative** footer, the Discovery **Option** button or the secondary-bar **Card** / **Initiative**
actions SHALL leave the drawer and item count unchanged. Completing the click SHALL create the new
item and show it in the drawer. These actions SHALL trigger only on click, never on mouse down.

#### Scenario: Pressing a board create button while a drawer is open

- **WHEN** a person presses and holds an embedded or secondary-bar create button while a card drawer is open
- **THEN** the open drawer stays visible and no item is created yet
- **AND** releasing the click creates one new item and opens it in the drawer

#### Scenario: Clicking empty board ground still dismisses the drawer

- **WHEN** a person presses empty board ground rather than a create button
- **THEN** the open side drawer dismisses as before

### Requirement: New items open with their name field focused

Every new card, initiative or option SHALL open in the drawer with its Title field focused and its
placeholder selected, so typing immediately replaces it. This SHALL hold whether the item was made
from a column footer, the secondary bar or Discovery, and when the new item replaces another open
card drawer.

#### Scenario: Making a new item while a drawer is open

- **WHEN** a person clicks Card, Initiative, Add card, Add initiative, Add option or Option while another card drawer is open
- **THEN** the new item opens in the drawer with its Title field focused
- **AND** typing replaces the placeholder name

### Requirement: Title and description edits offer a clear finish control

While the drawer's title or description field is focused, it SHALL offer a **Done** control that
ends the edit and leaves the field unfocused; the value keeps saving live and its single history
entry is written when the edit ends. Enter SHALL finish the single-line title and Ctrl/Cmd+Enter
SHALL finish the description without inserting a new line.

#### Scenario: Finishing the title

- **WHEN** a person edits the title and clicks **Done** or presses Enter
- **THEN** the title edit finishes, the field loses focus, and the control disappears
- **AND** the new title remains on the card

#### Scenario: Finishing the description

- **WHEN** a person edits the description and clicks **Done** or presses Ctrl/Cmd+Enter
- **THEN** the description edit finishes, the editor loses focus, and the control disappears
- **AND** the saved description reopens with the added text

### Requirement: Board scrollbars do not change column layout

The board and management-board vertical scrollers SHALL reserve their scrollbar gutter so showing
or hiding a vertical scrollbar never changes the content width or column widths.

#### Scenario: Scrollbar appears or disappears

- **WHEN** board content changes between overflowing the viewport vertically and fitting it
- **THEN** the vertical scrollbar gutter stays reserved
- **AND** the cards and initiatives columns keep the same widths

### Requirement: Hovering an initiative responds through its stack

Hovering an interactive wide initiative at Full or Summary SHALL lift the top card and its back
sheet as one stack: the sheet stays visible, fans out slightly below the card, shares a raised
shadow, and deepens its border; the top card takes the ordinary card hover border. At Compact the
bottom stack cue SHALL deepen on hover. Locked or inert cards SHALL NOT answer hover.

#### Scenario: Hovering a Full or Summary initiative

- **WHEN** a person hovers an interactive wide initiative at Full or Summary
- **THEN** its back sheet stays visible and shifts slightly below the card
- **AND** the sheet shows a raised shadow and a deeper border
- **AND** the top card takes the ordinary card hover border

#### Scenario: Hovering a Compact initiative

- **WHEN** a person hovers an interactive Compact initiative
- **THEN** its bottom stack cue deepens

#### Scenario: A locked initiative stays still

- **WHEN** a person hovers a locked or inert initiative
- **THEN** neither the card nor its stack takes the hover lift

### Requirement: Small state changes use short one-shot motion

Creation, overlay entry, blocking, completion and progress changes SHALL animate only the changed
element with one shared curve and no bounce: a settle for new items, rise for sheets, menus and
pickers, reveal for blocker callouts and blocked wash, stamp settle and check draw for completion,
and a width/colour glide for progress. Motion SHALL be one-shot, exits instant, and reduced motion
SHALL make it instant.

#### Scenario: A new item is created

- **WHEN** a card, option or initiative is created on a visible board
- **THEN** the new item fades and rises into its lane once
- **AND** existing cards, a board opening and a filter change do not take the entrance

#### Scenario: A sheet or menu opens

- **WHEN** a phone sheet or a floating menu opens
- **THEN** the sheet rises from the foot and the menu rises from its trigger
- **AND** closing them is instant

#### Scenario: A card becomes blocked

- **WHEN** an item becomes blocked
- **THEN** its blocked callout reveals with a slight fade and shift and the card surface warms once
- **AND** an already-blocked card opening does not replay the reveal

#### Scenario: A card becomes done

- **WHEN** an item becomes done
- **THEN** its Done stamp settles once and its check draws
- **AND** cards already done when a board opens show the stamp still

#### Scenario: Progress changes

- **WHEN** delivery stage counts change
- **THEN** the stage segments glide to their new widths and colours over 300ms

#### Scenario: Reduced motion

- **WHEN** the person prefers reduced motion
- **THEN** every change above happens immediately with the final state shown

### Requirement: Wide side drawers open instantly

Wide side drawers SHALL open instantly with no slide, fade or transform, so the board and page
never shift sideways or gain a horizontal scrollbar.

#### Scenario: Opening a wide side drawer

- **WHEN** a person opens a card, filters or board activity in a side drawer on a wide window
- **THEN** the drawer appears immediately with no slide, fade or transform
- **AND** the page gains no horizontal overflow or scrollbar

### Requirement: A selected wide initiative hides its stack

A selected wide initiative SHALL hide its stacked sheet so nothing hangs below or tints the
rounded corners of the selection frame. The selection frame SHALL sit on the card alone.

#### Scenario: Selecting a wide initiative

- **WHEN** a person selects a wide initiative at Full or Summary
- **THEN** its stacked sheet is hidden while selected
- **AND** the selection frame sits cleanly on the card alone

### Requirement: Card focus ring follows the card face and selection

An unselected wide initiative SHALL draw its keyboard focus ring on its rounded card face rather
than around the outer stack wrapper. A selected card SHALL keep its indigo selection frame as the
focus indicator without drawing a second focus ring when focus returns to it.

#### Scenario: Focus returns to a selected initiative

- **WHEN** a person opens the command palette while a wide initiative is selected and dismisses it
- **THEN** focus returns to the card
- **AND** only its rounded selection frame is drawn, with no square outer ring

#### Scenario: Keyboard focus on an unselected initiative

- **WHEN** a person focuses an unselected wide initiative with the keyboard
- **THEN** its focus ring follows the rounded card face

### Requirement: Full-card dependency rows show a rich linked-card preview

At Full detail, hovering a **Links (N)** dependency row SHALL show a rich preview of the linked
card instead of a native tooltip. The row SHALL keep no `title` attribute. The preview SHALL close
on pointer leave, scroll or resize, and the row SHALL still open the linked item without opening
the source card.

#### Scenario: Hovering a dependency row

- **WHEN** a person hovers a dependency row on a Full card face
- **THEN** the preview names the linked card's title, blocked reason when present, priority, type or
  category, people, deadline, tags, status, board and column
- **AND** no native tooltip appears
- **AND** moving the pointer off the row closes the preview

#### Scenario: A dependency row stays a way in

- **WHEN** a person presses a dependency row after reading its preview
- **THEN** the linked item opens in the side drawer on the current board
- **AND** the source card does not open

### Requirement: Board settings includes an Access tab for board administrators

Board settings SHALL include an **Access** tab only when the person is an account Admin or an
Administrator of that board. The tab SHALL present the board's workspace-visible or private setting
and each workspace member's board role, and SHALL save those changes without closing the dialog.

#### Scenario: Board administrator edits access

- **WHEN** an account Admin or board Administrator opens Board settings and chooses Access
- **THEN** the dialog shows the board visibility and board user roles
- **AND** saving reports that the access was saved

#### Scenario: Board manager or reader

- **WHEN** a board Manager, User or Reader opens Board settings where allowed
- **THEN** the Access tab is absent
