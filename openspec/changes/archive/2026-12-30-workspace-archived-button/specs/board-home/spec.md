## MODIFIED Requirements

### Requirement: Workspace Home is an organized board library

Workspace Home SHALL show a left rail (All boards, Today, Files, Templates when permitted,
Categories, Labels) and a main area (Favorites, All boards). Every live board SHALL appear once;
archived boards SHALL open from an **Archived** button at the right of the board-type filter row,
never from rail controls. Boards SHALL appear only as cards: 2-column Favorites, 3-column All
boards, with no stats strip, local search, Sort, Organize or layout toggle.

#### Scenario: A band is selected

- **WHEN** a person filters the home to Team boards
- **THEN** the visible list narrows to Team boards
- **AND** the All count still describes the whole list it would show

#### Scenario: A board is archived

- **WHEN** a board is archived
- **THEN** it leaves the live board list and favourites
- **AND** the Archived button on the type-filter row names the archived count for the current selection and opens the archived view
- **AND** the archived board can be opened read-only from there or unarchived back to the live list

#### Scenario: Browsing archived boards in a category

- **WHEN** a person selects Engineering and presses the Archived button on the type-filter row
- **THEN** the page title names Engineering's archived boards and shows only archived boards in that category and selected band
- **AND** a back action returns to Engineering's live boards
- **AND** an archived board has an Unarchive action when the person may manage boards

#### Scenario: Browsing all archived boards

- **WHEN** a person with no category or label selected presses the Archived button
- **THEN** the page title reads Archived boards and lists every archived board in the selected band
- **AND** the same button sits to the right of All, Team, Program and Portfolio on their row

#### Scenario: Opening Workspace Home

- **WHEN** a person opens Workspace Home with favourite and other boards
- **THEN** All boards is selected, favourites appear as 2-column cards and all boards as a 3-column card grid
- **AND** no workspace statistics bar, Filter boards field, Sort menu, Organize button or List toggle is present

#### Scenario: Narrowing and clearing

- **WHEN** a person chooses a category or a label
- **THEN** that single selection replaces the Workspace Home title with its name and shows only its live boards
- **AND** choosing the selected choice again returns to Workspace Home

### Requirement: Categories organize boards by org structure

The rail SHALL list Categories with built-in General first, then workspace categories in creation
order, each with a live count and no archived control. General SHALL always exist, unchanged and
undeletable, holding boards without a live category. Each board SHALL have one category; deleting
another moves its boards to General. Selecting a category shows its live boards and names the
title. Authorized people create, rename and delete other categories without reordering.

#### Scenario: General is built in

- **WHEN** a person opens Workspace Home or an empty workspace
- **THEN** General is the first category and has no rename or delete controls
- **AND** boards without another category are counted under General

#### Scenario: Filter by category and delete one

- **WHEN** a person selects a category
- **THEN** the title names that category and the cards show that category's live boards
- **WHEN** an authorized person deletes a non-General category
- **THEN** its boards appear under General and no remove-loss confirmation removes the boards

#### Scenario: Every category can browse its archived boards

- **WHEN** a person selects a category, including General, and presses the Archived button on the type-filter row
- **THEN** only archived boards for that category are listed
- **AND** unarchiving one moves it back to the category's live boards

### Requirement: Workspace page titles carry a place icon

Each workspace page title SHALL show an icon tile beside its text identifying the kind of place:
LayoutGrid for Workspace Home, LayoutTemplate for Templates, CalendarCheck for Today, Paperclip for
Files, Settings for Workspace settings, Archive for the archived-board view, Building2 for a
category, and a Tag with the label's colour dot for a label. The icon SHALL be hidden from assistive
technology.

#### Scenario: A category selection title

- **WHEN** a person selects a category on Workspace Home
- **THEN** the title names the category with a Building2 icon beside it

#### Scenario: An archived-board view title

- **WHEN** a person opens the archived-board view from the Archived button
- **THEN** the title names the selection's archived boards or Archived boards with an Archive icon beside it

#### Scenario: A label selection title

- **WHEN** a person selects a label on Workspace Home
- **THEN** the title names the label with a Tag icon and the label's colour dot beside it

#### Scenario: Built-in workspace views

- **WHEN** a person opens Today, Files or Workspace settings
- **THEN** the title carries the matching CalendarCheck, Paperclip or Settings icon
- **AND** the heading's accessible name is only its title text
