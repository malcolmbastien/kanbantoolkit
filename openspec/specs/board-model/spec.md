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

### Requirement: A board has a level of detail

A board SHALL offer a Detail dial with four levels, from least to most detailed: **Mini**, **Compact**,
**Summary** and **Full**. The level SHALL be a reading choice kept per board for the person choosing
it: it SHALL NOT change a placement, a rollup, a limit or a warning. A board nobody has chosen for
SHALL open at Full. Design mode SHALL draw Full and disable the dial, and the chosen level SHALL
return when design mode ends.

#### Scenario: A level is chosen

- **WHEN** a person chooses Compact on a board
- **THEN** that board's cards are drawn at Compact detail
- **AND** another board keeps its own level

#### Scenario: Design mode

- **WHEN** a person enters design mode on a board at Compact detail
- **THEN** its cards are drawn at Full detail and the dial is disabled
- **AND** when design mode ends the board is at Compact detail again

### Requirement: A Compact card is one line

A card at Compact detail SHALL be drawn as one line in its cell's list: the type's colour, the
title on a single line, a marker when it is blocked or carries a warning, its due day when it has
one, and its first assignee. It SHALL keep every reason, every assignee and the parent it rolls up to
in its hover reading and its accessible name, and it SHALL open and lift like a card at any other
level. It SHALL NOT draw a footer band, a progress bar or a list of criteria or checklist lines.

#### Scenario: A long title

- **WHEN** a card's title is longer than the line
- **THEN** the title is cut at the end of the line
- **AND** the whole title is in the card's accessible name and its hover reading

#### Scenario: Dropping a card

- **WHEN** a person drags a card over a cell at Compact detail
- **THEN** the cell shows the place the card would land between its cards, as at Summary detail

### Requirement: Compact initiatives cells give back their floor

At Compact detail an empty cell of the initiatives flow SHALL NOT keep the floor height it keeps at
the other levels, and SHALL still be a place an initiative can be dropped.

#### Scenario: An empty cell

- **WHEN** a program board at Compact detail has a cell with no initiative
- **THEN** the cell is shorter than the same cell at Summary detail
- **AND** an initiative dropped on it lands in it
