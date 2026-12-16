# board-model Specification

## Purpose

Defines the fixed shape every board's work is read through: typed stages, flows, placements and rollups.

## Requirements

### Requirement: Every flow has four fixed stages

A board SHALL have exactly one top-level column for each of Backlog, Not Started, In Progress and Done in every flow. A split SHALL refine a stage into cells without adding another stage.

#### Scenario: A stage is split

- **WHEN** a team splits In Progress into Dev and Test
- **THEN** both cells still read as In Progress
- **AND** the board still has one In Progress section

#### Scenario: The top-level stages cannot be added or removed

- **WHEN** a person edits a board's flows
- **THEN** the four stage columns remain fixed
- **AND** refinement happens by splitting a column

### Requirement: A card is one item with one placement per board

A card SHALL keep its identity, history and relationships when it moves. Its board and cell SHALL be a placement, not a copy of the item.

#### Scenario: A card moves between cells

- **WHEN** a card moves from Backlog to Dev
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

A card type SHALL be a label and a colour, and MAY carry one icon from the app's curated set. When set, the icon SHALL stand beside the type's name in the type's colour on the card face and in the type menu. When absent or not recognised, nothing SHALL be drawn in its place. The icon SHALL be a label only: it SHALL NOT affect columns, status, rollup, WIP, filters or metrics. The built-in None type SHALL never carry one.

#### Scenario: A bug beside its name

- **WHEN** the Bug type carries the bug icon
- **THEN** a bug card's face shows the icon beside **BUG**
- **AND** the drawer's type menu shows the same icon beside **Bug**

#### Scenario: No icon, no mark

- **WHEN** a type carries no icon
- **THEN** its chip and menu row read exactly as they did before, name and colour only

#### Scenario: The icon is chosen where the type is

- **WHEN** a person edits a card type in Board settings, on the Cards tab
- **THEN** they can pick an icon or clear it to none, beside the name and colour

### Requirement: The board bar offers Edit layout before Board settings

The board bar SHALL offer **Edit layout** before **Board settings**, in the bar and in the narrow-window menu alike, and the command palette's action SHALL use the same words. **Edit layout** SHALL open the lane and flow editor; **Board settings** SHALL open the settings dialog. Their permissions SHALL NOT change.

#### Scenario: The pair, in order

- **WHEN** a person reads the board bar on a board they may design and set up
- **THEN** **Edit layout** stands before **Board settings**

#### Scenario: The narrow window

- **WHEN** the bar's actions step into the More actions menu
- **THEN** **Edit layout** still precedes **Board settings** there

### Requirement: Card types and initiative kinds are created from behind their buttons

Board settings' Cards tab SHALL NOT show the new-card-type or new-initiative-kind form until its **New card type** or **New initiative kind** button is pressed, and the Tags tab SHALL NOT show the new-tag form until its **New tag** button is pressed. Opening a form SHALL focus its name field. Creating the type, kind or tag, or cancelling, SHALL close the form again. Enter in the name field SHALL create; Escape SHALL cancel.

#### Scenario: The tab at rest

- **WHEN** a person opens Board settings on the Cards tab
- **THEN** the existing types and kinds are listed
- **AND** neither creation form is shown, only the two buttons that open them

#### Scenario: Creating a type

- **WHEN** a person presses **New card type**, names the type and confirms
- **THEN** the type exists, the form closes, and the new type stands in the list

#### Scenario: Creating a tag

- **WHEN** a person presses **New tag**, names the tag and confirms
- **THEN** the tag exists, the form closes, and the new tag stands in the list

### Requirement: A type's icon is picked from a popover, like its colour

The icon choice for a card type SHALL sit behind a trigger showing the current choice, opening a panel that offers no icon and each curated glyph. Choosing SHALL close the panel. A press outside it, or Escape, SHALL close it without closing Board settings, and focus SHALL return to the trigger.

#### Scenario: Picking a glyph

- **WHEN** a person opens the icon trigger for a type and chooses a glyph
- **THEN** the panel closes and the trigger shows that glyph

#### Scenario: Leaving the panel alone

- **WHEN** a person presses Escape with the icon panel open
- **THEN** the panel closes, the settings dialog stays open, and the trigger holds focus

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

A tag SHALL be a name and a colour, and MAY carry one icon from the curated set. When set, it SHALL stand beside the tag's name in the tag's colour wherever the tag is read beside its colour; when absent or unknown, nothing SHALL be drawn in its place. It SHALL NOT affect filtering, status, rollup or metrics.

#### Scenario: A shield beside security

- **WHEN** the *security* tag carries the shield icon
- **THEN** a card wearing it shows the shield beside **security** in the tag's colour
- **AND** the tag picker offers it with the same shield beside its name

#### Scenario: No icon, the reading as before

- **WHEN** a tag carries no icon
- **THEN** its chips, picker rows and filter rows read exactly as they did before

#### Scenario: The icon is chosen where tags are

- **WHEN** a person opens a tag's icon trigger in Board settings, on the Tags tab
- **THEN** the same popover as a card type's offers no icon and each curated glyph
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

### Requirement: A cards-flow lane may be Queue or Active

A cards-flow lane SHALL be **Queue** or **Active**; no kind set SHALL read as Active. The kind is set in lane settings, inherited dynamically from the nearest marked ancestor, and recorded on each move into the lane; it is a label only (no move held, no status, rollup, WIP or filter affected). Template lanes carry the same mark (cards flows only), onto boards made from them and back on save.

#### Scenario: A queue, marked

- **WHEN** a team marks its Ready lane Queue in the lane settings
- **THEN** the lane header shows the queue mark
- **AND** cards moved into it are recorded as landing in a queue lane

#### Scenario: Unmarked reads Active

- **WHEN** a lane carries no kind
- **THEN** it reads as Active everywhere the kind is read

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

### Requirement: A card cannot leave a cell with an unticked exit criterion

A card SHALL NOT move out of a cell while any of that cell's exit criteria is unticked. Moving the
card within the same cell SHALL remain allowed. A cell with no exit criteria, and a card with all of
them ticked, SHALL NOT refuse the move. A refusal SHALL name the cell and the unticked count and
carry code `exit_criteria_open` with details `{ laneId, laneName, remaining }`.

#### Scenario: An unticked criterion stops the move

- **WHEN** a card in a cell with two criteria has one ticked and is dragged to another cell
- **THEN** the card stays in its cell at its place
- **AND** the refusal says the cell has 1 unticked exit criterion

#### Scenario: Repositioning inside the cell still works

- **WHEN** a card in that cell is dropped at another place within the same cell
- **THEN** its position changes and it stays in the cell

#### Scenario: All criteria ticked

- **WHEN** every criterion of the cell is ticked and the card is moved to another cell
- **THEN** it moves and keeps its ticks

#### Scenario: Entering a cell that lists criteria

- **WHEN** a card in a cell with no criteria is moved into a cell that lists criteria
- **THEN** the card moves; only the cell being left is checked

### Requirement: Exit-criteria refusals are uniform and cannot be waived

Every move path — drag, the card menu, the panel's Column control, bulk move, command palette,
`/api/v1` and MCP — SHALL refuse in the same words, before the WIP policy. A WIP reason SHALL NOT
waive the gate. The app SHALL announce the refusal as it does a blocked WIP move, and a tick SHALL
stay on the card after it leaves.

#### Scenario: The API refuses in the domain's words

- **WHEN** a token moves a card whose current cell has an unticked criterion
- **THEN** the answer is `422` with error code `exit_criteria_open` and details naming the cell and `remaining`

#### Scenario: A WIP reason does not waive it

- **WHEN** the destination is full under `justify` and the card's cell has an unticked criterion
- **THEN** the move is refused for its exit criteria before a reason is asked

#### Scenario: A bulk move is refused whole

- **WHEN** a group includes a card whose cell has an unticked criterion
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

### Requirement: A refused exit-criteria move shows a visible notice

When a move is refused because the card's cell has unticked exit criteria, the app SHALL show a
visible notice naming the card (or the count for a bulk move) and the cell's remaining count,
listing the unticked criteria when one card was refused. The notice SHALL dismiss itself after a timer and MAY be dismissed manually sooner. It SHALL also close when the card is opened, its
criterion is ticked, a move succeeds, or the board or view changes. It SHALL NOT block the board
or change any work.

#### Scenario: A single card is refused

- **WHEN** a person drags a card out of a cell whose exit criteria are unticked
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

- **WHEN** a group move or board handoff is refused because one card's cell has unticked criteria
- **THEN** the notice says how many cards were not moved and names the cell and remaining count
- **AND** it does not offer a single card's drawer

### Requirement: An exit-criteria move previews its refusal while dragging

While a card or group is dragged over a destination that would leave a cell with unticked exit
criteria, the drag preview SHALL refuse: the would-be gap SHALL show **Exit criteria open** with
the cell and remaining count, the target lane SHALL carry `data-drop-refusal` and a no-drop cursor,
and no card SHALL change. Repositioning in the same cell or a fully ticked cell SHALL keep the
ordinary gap; releasing over the refusal SHALL still raise the move-blocked notice.

#### Scenario: Dragging over another cell with a criterion open

- **WHEN** a person drags a card in Backlog with one unticked exit criterion over Done
- **THEN** Done's would-be gap reads `Exit criteria open` and `Backlog has 1 unticked exit criterion.`
- **AND** Done carries `data-drop-refusal` and a no-drop cursor while it is hovered
- **AND** releasing leaves the card in Backlog and raises the existing move-blocked notice

#### Scenario: Repositioning stays allowed

- **WHEN** the same card is dragged within Backlog, or its last criterion is ticked before dragging
- **THEN** Backlog or Done shows the ordinary gap with no refusal marker or blocked hint

#### Scenario: A group carries a blocked card

- **WHEN** a selection contains a card whose cell has an unticked criterion and the destination
  would leave that cell
- **THEN** the whole group's drop preview is refused

### Requirement: A card's priority mark is legible at a glance

A card's priority SHALL be drawn as a bold chevron mark with a strong tone: Urgent rose, High
amber, Medium sky and Low slate, each at the seventh step of its hue. At Full, Summary, the Mini
hover layer and pip previews the icon SHALL be 16px at stroke width 2.75; on the Mini tile it
SHALL be 14px at the same stroke width. The mark SHALL keep its accessible name and title and
SHALL NOT change the card's fields, status, rollup, WIP or filters.

#### Scenario: A High card at Full or Summary

- **WHEN** a High-priority card is drawn at Full or Summary detail
- **THEN** its priority icon is 16px with a 2.75 stroke in the stronger amber tone
- **AND** its accessible name reads `Priority: High`

#### Scenario: A priority card at Mini

- **WHEN** a priority card is drawn at Mini detail
- **THEN** its priority icon is 14px with a 2.75 stroke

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

On a team board, **Edit layout** SHALL let a person rename the initiatives flow in its header,
like a cards flow. The name SHALL be saved with the board design, survive a reload and label the
initiatives band and its controls. A program or portfolio board SHALL keep the standard heading
and SHALL NOT offer the rename control. Renaming SHALL NOT change the four typed sections, the
cells, placements, rollups or history; an empty name SHALL be refused.

#### Scenario: Naming the initiatives flow

- **WHEN** a person on a team board opens **Edit layout**, renames **Initiatives workflow** to
  **Outcomes** and saves
- **THEN** the band reads **Outcomes** after saving and after a reload
- **AND** its four typed sections and the initiatives in them are unchanged

#### Scenario: Leaving edit mode

- **WHEN** a person has left **Edit layout**
- **THEN** the initiatives flow's name is a heading, not a rename control

#### Scenario: A coordination board

- **WHEN** a person opens a program board's initiatives flow
- **THEN** it keeps the standard **Initiatives workflow** heading and offers no rename control

### Requirement: A workflow carries a colour and optional icon

Every board flow SHALL have a mark colour and MAY carry one icon from the curated set. In **Edit
layout** its header SHALL offer colour and icon pickers beside its name. Choosing SHALL update the
mark at once and save with the design, without changing its name, columns, placements, rollups,
WIP, filters or metrics. A flow without an icon SHALL draw a coloured dot; one with an icon SHALL
draw that glyph in its colour instead. Unknown values SHALL fall back to the defaults.

#### Scenario: Choosing a workflow mark

- **WHEN** a person in **Edit layout** chooses Rose and the Bug icon for a workflow and saves
- **THEN** the workflow header shows the bug in rose, before and after a reload
- **AND** the workflow's columns and work are unchanged

#### Scenario: No icon

- **WHEN** a workflow carries no icon
- **THEN** its header draws a coloured dot in its mark colour

### Requirement: Templates preserve a workflow's mark

A template SHALL keep each flow's colour and icon, and a board made from it SHALL carry the same
mark.

#### Scenario: A template

- **WHEN** a team saves a board with a coloured, icon-bearing workflow as a template and makes a
  board from it
- **THEN** the new board's workflow carries the same colour and icon
