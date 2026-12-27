## REMOVED Requirements

### Requirement: An active saved filter is marked and cleared without deleting it

**Reason**: Saved filters are now saved views that also carry board reading choices and filter mode.

**Migration**: See **An active saved view is marked and cleared without deleting it** below.

### Requirement: Saving a filter asks for a name after Save is chosen

**Reason**: The saved action is named Save current view and stores the whole view.

**Migration**: See **Saving a view asks for a name after Save is chosen** below.

### Requirement: Saved filters keep the current text filter

**Reason**: Saved views keep the text filter beside their property and reading choices.

**Migration**: See **Saved views keep the current text filter** below.

### Requirement: A saved filter can be updated in place

**Reason**: Updating now replaces the saved view's reading choices and filter mode along with its filters and text.

**Migration**: See **A saved view can be updated in place** below.

### Requirement: Saved filters show matching card counts

**Reason**: The saved entries are named saved views; their filter-based counts still do not depend on reading choices.

**Migration**: See **Saved views show matching card counts** below.

## MODIFIED Requirements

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

#### Scenario: A saved filter is active while scrolled

- **WHEN** a person applies a saved view and scrolls the drawer body to its end
- **THEN** the active-filter bar stays visible in the drawer header and names the saved view
- **AND** it states the matching count and offers **Clear filters**

#### Scenario: An unsaved filter is active

- **WHEN** a person changes filter choices without matching a saved view
- **THEN** the active-filter bar reads **Filters active** and offers the matching count and **Clear filters**

#### Scenario: Clearing from the bar

- **WHEN** the person presses **Clear filters** in the active-filter bar
- **THEN** the filters clear, the bar disappears, and saved views remain

## ADDED Requirements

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
