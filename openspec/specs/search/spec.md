# search Specification

## Purpose

Defines what a query finds on a card and how the answer explains itself.

## Requirements

### Requirement: Search reads the words on the card

A search SHALL match, case-insensitively, a card's title, description, external link label and its
notes. A move or an edit is not a note and SHALL NOT be searched. Archived cards SHALL be left out of
the global result list.

#### Scenario: A word in a note

- **WHEN** a note contains the query and no other field does
- **THEN** the card is a result
- **AND** the match says it was found in a note

### Requirement: A result says where it matched

Each result SHALL carry the field that matched and an excerpt around the hit, with the matched text
distinguishable from the text before and after it.

#### Scenario: Title wins over body

- **WHEN** the query appears in both the title and the description
- **THEN** the result names the title as the field

### Requirement: The answer is scoped to the caller's workspace

Search SHALL return only cards in the caller's workspace, and SHALL NOT reveal a card from another
workspace through a match or a count.

#### Scenario: A card in another workspace

- **WHEN** a query matches a card in a workspace the caller is not in
- **THEN** it is absent from the answer

### Requirement: Description references are searched by their labels

Explanations of a search hit in a card description SHALL read inline card and teammate references
by the `#Title` and `@Name` labels the description shows, resolving current titles where the
workspace knows them, and SHALL NOT show the stored reference markup or target ids.

#### Scenario: Searching a card description with a reference

- **WHEN** a query matches words around a card reference in a description
- **THEN** the result excerpt shows the reference as `#Title` or `@Name`
- **AND** no target id appears in the excerpt

### Requirement: The board Search view groups its filters

The board Search view SHALL keep its filters in one block: a **Filters** header with **No filters**
or **Filters active** beside **Clear filters** when active; a **Saved views** row; the query field;
**Quick filters**; eight aligned fields; **Stage** and **Signals** groups. The lane-age field SHALL
read **Time in lane**, empty choice **Any time in lane**. Header and phone toggle SHALL NOT count
categories; phones fold filters and quick chips behind the toggle.

#### Scenario: Reading the filters on a wide window

- **WHEN** a person opens the board Search view
- **THEN** the eight fields share one aligned row of equal width
- **AND** the lane-age field reads **Time in lane** and its empty choice reads **Any time in lane**
- **AND** Quick filters, Stage and Signals appear as separate labelled groups
- **AND** the header says **No filters**
- **AND** **Saved views** sits in its own row below the header, above the query field

#### Scenario: Narrowing the results

- **WHEN** a person chooses a filter without matching a saved view
- **THEN** **Filters active** sits beside **Clear filters**
- **AND** clearing restores **No filters** and removes the clear control

#### Scenario: Applying a saved view

- **WHEN** a person applies a saved view in Search
- **THEN** the Saved views control names it and the header draws no separate saved-view status
- **AND** the phone Filters toggle names it while the filter block is closed

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block, quick chips and properties stay behind the **Filters** toggle until it is opened

### Requirement: The Search view's person filter searches the workspace

The Person field in the board Search view SHALL be a searchable picker of workspace people with
removable selected chips and **Unassigned**, not a permanent list. It SHALL cap its visible matches
and ask for typing to narrow the rest. Chosen people and **Unassigned** SHALL compose as in the
Card filters drawer.

#### Scenario: A workspace person with no matching work

- **WHEN** a workspace person is searched in the Search view's Person field
- **THEN** they are offered and choosing them adds a removable chip and narrows the results

#### Scenario: A large directory

- **WHEN** more workspace people match than the picker shows at once
- **THEN** the list caps its first page and says to type to narrow the rest

#### Scenario: Combining people and Unassigned

- **WHEN** a person chooses a teammate and also ticks **Unassigned**
- **THEN** the results include cards assigned to that teammate and unowned cards
- **AND** removing the chip leaves **Unassigned** active, and **Clear filters** clears both

### Requirement: The board Search view lists live work without a query

On team and program boards, the board Search view SHALL list the board's live cards and
initiatives when no query is entered, paginated, with active Card filters and search-only Stage
narrowing. It SHALL NOT show a summary line before a query; a query narrows the list with
results and excerpts. A board with no live items or no filter matches shows an empty state. A
portfolio board follows the objective Search requirement below.

#### Scenario: Opening Search with no query

- **WHEN** a person opens a card board's Search view with an empty query
- **THEN** the board's live items are listed, paginated, without match excerpts or a summary line
- **AND** applying a filter narrows the list

#### Scenario: A query narrows the list

- **WHEN** a person types a query
- **THEN** the result summary and match excerpts return and only matching live items are listed

#### Scenario: No live items or no filter matches

- **WHEN** the board has no live items, or the active filters match none
- **THEN** the view shows an empty state explaining the situation

### Requirement: Search filter choices carry their vocabulary styling

The board Search view's Type, Priority, Tag and Initiative filters SHALL render each choice with
the same mark used elsewhere: card types with their colour/icon (None bare), initiatives with
their kind mark or Initiative type mark, priorities with their chevron and tone, and tags with
their colour/icon. The selected trigger SHALL show the chosen mark and label. The eight filter
fields SHALL stay aligned and the controls SHALL remain operable by keyboard and touch.

#### Scenario: Opening a styled Search filter

- **WHEN** a person opens Type, Priority, Tag or Initiative in the Search filter block
- **THEN** the options show the vocabulary marks and the selected option is marked

#### Scenario: Choosing a styled option

- **WHEN** a person chooses an option
- **THEN** the filter applies and the trigger shows that option's mark and label

### Requirement: The Search results table splits Type and Name

On a wide window the board Search view's results table SHALL give each row a separate **Type**
column for the type badge and **Name** column for the title and match excerpt, with **Blocked** in
the **Status** column, so every title starts at the same left edge whatever the type label's
width. The **Due** column SHALL show only a due date (or **—**) and never days in lane; a due chip
SHALL stay on one line. On a phone the row list keeps its title and metadata layout and carries no
lane-age text.

#### Scenario: Reading the results table

- **WHEN** a person opens the board Search view on a wide window
- **THEN** the table headers are **Type**, **Name**, **Status**, **People**, **Priority**, **Due**, **Created** and **Tags**
- **AND** type badges line up in the Type column and every title begins at the same left edge in the Name column
- **AND** a match excerpt sits beneath the title in the Name column
- **AND** a blocked row shows **Blocked** in the Status column, not in Name

#### Scenario: Reading the Due column

- **WHEN** a result has no due date, or has an overdue due date
- **THEN** its Due cell shows **—** or the due chip respectively, with no days-in-lane text
- **AND** the due chip stays on one line

#### Scenario: Rows with different type labels

- **WHEN** rows show labels of different widths such as **Bug**, **User Story** and **Initiative**
- **THEN** their titles still start at the same horizontal position
- **AND** clicking a title still opens that card

### Requirement: Search filter dropdowns show matching counts

The board Search view's filter dropdowns SHALL show how many matching items each choice holds,
counted against the current Search query, stage and all other filters while ignoring that field's
own filter. Counts SHALL update with the query and filters, count zero as 0, be announced as an
item count, and align in one column with a fixed check slot so selecting a choice never moves a
count. **Any** or **All** choices count every item matching the other filters.

#### Scenario: Reading Type counts

- **WHEN** a person opens the Search Type filter with a query and other filters active
- **THEN** each type choice shows how many matching items carry that type under the other filters
- **AND** the current Type selection does not narrow its own group counts
- **AND** **All types** counts every item matching the other filters

#### Scenario: Counts follow the query and filters

- **WHEN** the query, stage or another filter changes
- **THEN** reopening a filter dropdown shows the updated counts
- **AND** a choice with no matching items shows 0

#### Scenario: A selected choice keeps counts aligned

- **WHEN** a person opens a filter dropdown with one choice selected
- **THEN** every choice's count shares the same right edge
- **AND** the selected check mark sits in its reserved slot without moving its count

#### Scenario: Counts on every dropdown

- **WHEN** a person opens Person, Priority, Tag, Initiative, Time in lane, Created or Last updated
- **THEN** its choices show matching-item counts for the current query, stage and other filters

### Requirement: Search omits Sub-task items and Type choice

Search SHALL omit items whose type is Sub-task from results, counts and the board Search view's
Type filter choices, while leaving the workspace's Sub-task vocabulary and other surfaces
unchanged.

#### Scenario: Searching a board with a Sub-task item

- **WHEN** a live item on the board has the Sub-task type and its words match the query
- **THEN** it is absent from the Search results and filter counts

#### Scenario: Type choices in Search

- **WHEN** a person opens the Search Type filter
- **THEN** Sub-task is not offered as a choice

### Requirement: Search keeps its query in the filter block and clears everything

On a wide window Search SHALL put its query field inside the same labelled filter block as the
property controls, quick filters and saved views, with the result summary and keyboard hint beneath
it. The query SHALL count as an active filter, and **Clear filters** SHALL sit at the top of that
block above the search field and clear the query, property filters and stage while leaving saved
views stored. The Search view SHALL NOT offer a sort preference; results SHALL stay ordered by
relevance.

#### Scenario: Reading the integrated query field

- **WHEN** a person opens the Search view on a wide window
- **THEN** the query field, result summary and keyboard hint sit inside the filter block
- **AND** **Clear filters** sits at the top above the query field when anything is active
- **AND** no sort preference control is shown

#### Scenario: Searching marks filters active

- **WHEN** a person types a search term
- **THEN** the header reads **Filters active** and **Clear filters** is offered
- **AND** the summary names the result count without saying how results are sorted

#### Scenario: Clearing everything

- **WHEN** a person clicks **Clear filters** with a query, a filter and a stage active
- **THEN** the query field empties, the filters and stage clear, **No filters** returns
- **AND** saved views remain stored for later use

#### Scenario: On a phone

- **WHEN** a person opens Search on a phone
- **THEN** the query field stays visible while the filter controls and quick chips fold behind the **Filters** toggle

### Requirement: Search keeps its layout stable when the scrollbar appears

The board Search view SHALL reserve its vertical scrollbar gutter so the filter card, query field
and results table keep the same horizontal position and width whether or not the vertical
scrollbar is present. Its content SHALL NOT shift sideways when a query or filter changes the list
between a short and a scrolling view.

#### Scenario: A short result list becomes a scrolling one

- **WHEN** a person narrows Search to a short result list with no vertical scrollbar and then
  clears the query so the full live list scrolls
- **THEN** the query field, filter card and results table keep the same horizontal position and
  width

#### Scenario: A scrolling list becomes short again

- **WHEN** the query narrows the scrolling list back to a short list
- **THEN** the Search content keeps the same horizontal alignment without shifting

### Requirement: Navigating board views clears active filters

Switching between a board's top-nav views SHALL clear every active card filter and the Search
query, so card filters never follow from the Board view to Search or back, or between any other
sections of the board. The global finder's Search this board action SHALL still open Search with
its explicit words and no active card filters.

#### Scenario: Board filters do not follow into Search

- **WHEN** a person has active card filters or a Text filter on the Board view and opens Search
- **THEN** Search opens with an empty query, **No filters**, no summary line and the unfiltered live list

#### Scenario: Search filters do not follow back to the Board

- **WHEN** a person has a query or filters in Search and returns to the Board view
- **THEN** the Board opens with no active filters or active-filter bar and an empty Text field

#### Scenario: Moving between other board sections

- **WHEN** a person leaves a filtered Board or Search view for another top-nav section and returns
- **THEN** the active filters and Search query are cleared

#### Scenario: The global finder bridge

- **WHEN** a person opens Search from the global finder's bridge
- **THEN** Search uses the bridge's words as its query and no card filters are active

### Requirement: The Search view offers the board's saved views

The Search view SHALL offer a **Saved views** control in its own row under the header, opening the
board and shared saved views as the Card filters drawer with the apply, active marker, update,
delete, share and naming flow. Applying one SHALL restore its text into the query, its property
filters and its board reading choices; **Clear filters** deactivates it but keeps the entry.

#### Scenario: Applying a saved view in Search

- **WHEN** a person saved a view in the Card filters drawer and opens **Saved views** in Search, then clicks that row
- **THEN** the matching results narrow, the saved row is marked with a check and **Active**
- **AND** the Saved views control names the active saved view
- **AND** the saved view's reading choices apply to the board

#### Scenario: Clearing a saved view in Search

- **WHEN** a person clicks **Clear filters** in the Search filter header while a saved view is active
- **THEN** the filters clear and the saved row is no longer marked **Active**
- **AND** the saved view remains listed for later use

#### Scenario: Deleting a saved view from Search

- **WHEN** a person deletes the saved view matching the active Search filters and layout and confirms
- **THEN** the confirmation names it and says the active filters will be cleared
- **AND** confirming removes it and clears the active filters, Search stage and query
- **AND** cancelling keeps the saved view and the active filters, stage and query

#### Scenario: Deleting an inactive saved view from Search

- **WHEN** a person deletes a saved view that does not match the active Search filters and layout and confirms
- **THEN** the confirmation names it and says active filters stay as they are
- **AND** confirming removes it and leaves the active filters, Search stage and query unchanged

#### Scenario: Sharing a saved view from Search

- **WHEN** a person presses **Copy link to saved view** in Search
- **THEN** the copied link carries the Search view, its saved query and the whole saved snapshot

### Requirement: The Search saved-view control names the active saved view

When a saved view matches the active Search filters and live board reading choices, the Saved views
control SHALL show its name in place of **Saved views** (truncated with the full name in a title),
and the header SHALL NOT show a separate saved-view status label. The phone Filters toggle SHALL
name the active saved view while the block is closed.

#### Scenario: A saved view is applied

- **WHEN** a person applies a saved view in Search
- **THEN** the Saved views control shows that view's name
- **AND** the phone Filters toggle names it while the filter block is closed

#### Scenario: Reading choices change in Search

- **WHEN** the active Search filters match a saved view but its board reading choices differ from the live board
- **THEN** the Saved views control reads **Saved views** and the header reads **Filters active**

### Requirement: Saved views sit above the Search query field

The board Search view SHALL place the **Saved views** control's row above the query field in the
filter card, below the **Filters** header on a wide window. The query field, summary and keyboard
hint SHALL follow beneath it, with quick filters and property fields below. On a phone the saved
views row and query field SHALL remain visible while the remaining filter controls fold behind the
**Filters** toggle.

#### Scenario: Reading the filter card order

- **WHEN** a person opens the Search view on a wide window
- **THEN** the **Filters** header, the **Saved views** row, the query field, **Quick filters** and the property fields appear in that order

#### Scenario: On a phone

- **WHEN** a person opens Search on a phone with the filter controls folded
- **THEN** the **Saved views** row and query field remain visible above the **Filters** toggle

### Requirement: Saved views show matching item counts in Search

Every saved-view row in the board Search view's saved-views list SHALL show how many live items
match that saved view's own stored query text and property filters under Search rules, independent
of the current query, filters, reading choices and stage. The count SHALL update when the board's
work or the saved view changes, and show 0 when nothing matches.

#### Scenario: Reading a saved view's Search count

- **WHEN** a person opens the Search view's saved-views list
- **THEN** each saved-view row shows how many live items its own stored text and filters match
- **AND** changing the current Search query, filters, reading choices or stage does not change those counts

#### Scenario: A saved text view matches nothing

- **WHEN** a saved view's stored text and filters match no live items in Search
- **THEN** its row shows 0

### Requirement: Search shares the quick filters and shared-view links

On team and program boards, the Search filter block SHALL offer the five quick-filter chips and
self-contained shared-view links as the Card filters drawer does. A portfolio board's Search
instead offers **Period** and **Health** filters and no card quick filters or saved views.

#### Scenario: Toggling a quick filter in Search

- **WHEN** a person presses **Blocked** and **Urgent** in the Search Quick filters row
- **THEN** both chips are pressed and both filters narrow the results
- **AND** pressing one chip again removes only its facet

#### Scenario: Saving a Search view keeps the board layout

- **WHEN** a person with non-default board detail, sort, grouping or density saves a Search query and filters
- **THEN** the saved view captures those reading choices and reapplying it restores them

#### Scenario: Opening a shared Search view elsewhere

- **WHEN** another browser opens a copied Search view link
- **THEN** Search opens with the stored query, property filters and quick chips applied, and reading choices restored
- **AND** the URL no longer carries the `viewState` token

### Requirement: A portfolio board's Search reads its managed objectives

On a portfolio board, Search SHALL list one row per objective across periods: Objective, Key
results, Period, Progress, Health and Initiatives (a row list on phones). It SHALL match objective
titles, descriptions, key results, period names and mapped initiatives, showing the matched
excerpt. Period and Health filters carry counts with Clear filters. Card filters, quick filters,
saved views and the card table SHALL NOT appear. Choosing a row SHALL open the board focused on
that objective.

#### Scenario: Reading a portfolio Search without a query

- **WHEN** a person opens Search on a portfolio board
- **THEN** every objective is listed across periods with its key results, period, progress, health and mapped initiatives
- **AND** no card Type, Person, Priority, Tag, Stage, Signals, quick-filter or saved-view controls are drawn

#### Scenario: Searching objectives and their managed text

- **WHEN** a person searches a word in an objective title, description, key result, period or mapped initiative
- **THEN** the matching objectives are listed with the matched field and excerpt
- **AND** the summary names the result count and query, and the query stays in the URL

#### Scenario: Filtering portfolio objectives

- **WHEN** a person chooses a period or a health such as **No coverage** or **At risk**
- **THEN** the list narrows to those objectives and the filter choices show matching counts
- **AND** **Clear filters** clears the query and both filters

#### Scenario: Opening an objective from portfolio Search

- **WHEN** a person chooses an objective row or title
- **THEN** the board view opens with that objective's period selected
- **AND** its rail item is pressed and its focused detail is visible
