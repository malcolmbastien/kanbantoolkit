## REMOVED Requirements

### Requirement: The Search view offers the board's saved filters

**Reason**: Saved filters are now saved views that also restore board reading choices and have a share control.

**Migration**: See **The Search view offers the board's saved views** below.

### Requirement: The Search saved-filter control names the active saved filter

**Reason**: The active control names the active saved view and requires its carried reading choices to match.

**Migration**: See **The Search saved-view control names the active saved view** below.

### Requirement: Saved filters sit above the Search query field

**Reason**: The row holds saved views above the query field.

**Migration**: See **Saved views sit above the Search query field** below.

### Requirement: Saved filters show matching item counts in Search

**Reason**: Saved views still show counts of matching live items independent of the current reading.

**Migration**: See **Saved views show matching item counts in Search** below.

## MODIFIED Requirements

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

#### Scenario: Applying a saved filter

- **WHEN** a person applies a saved view in Search
- **THEN** the Saved views control names it and the header draws no separate saved-view status
- **AND** the phone Filters toggle names it while the filter block is closed

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block, quick chips and properties stay behind the **Filters** toggle until it is opened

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

## ADDED Requirements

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

The Search filter block SHALL offer the same five quick-filter chips as the Card filters drawer
through the same additive facet toggles and identity rule for **My items**. Saving or updating from
Search SHALL capture the live board reading choices; **Copy link to this view** and **Copy link to
a saved view** in Search SHALL produce self-contained links that open Search with the stored query,
property filters and board reading choices applied.

#### Scenario: Toggling a quick filter in Search

- **WHEN** a person presses **Blocked** and **Urgent** in the Search Quick filters row
- **THEN** both chips are pressed and both filters narrow the results
- **AND** the matching Signals toggles reflect the same state, and pressing one chip again removes only its facet

#### Scenario: Saving a Search view keeps the board layout

- **WHEN** a person with a non-default board detail, sort, grouping or density saves a Search query and filters
- **THEN** the saved view captures those reading choices and reapplying it restores them

#### Scenario: Opening a shared Search view elsewhere

- **WHEN** another browser opens a copied Search view link
- **THEN** Search opens with the stored query in its query field, the property filters and quick chips applied, and the board reading choices restored
- **AND** the URL no longer carries the `viewState` token
