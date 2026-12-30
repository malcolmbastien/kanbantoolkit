## MODIFIED Requirements

### Requirement: Workspace Home is an organized board library

Workspace Home SHALL show a left rail with All boards, Today, Files, Templates when permitted,
Categories and Labels, and a main area with Favorites and All boards. Every live board SHALL appear
once; archived boards SHALL live under their category's archived-board view. Boards SHALL appear
only as cards: a 2-column Favorites grid and a 3-column All boards grid, with no stats strip, local
Filter boards field, Sort, Organize or layout toggle.

#### Scenario: A band is selected

- **WHEN** a person filters the home to Team boards
- **THEN** the visible list narrows to Team boards
- **AND** the All count still describes the whole list it would show

#### Scenario: A board is archived

- **WHEN** a board is archived
- **THEN** it leaves the live board list and favourites
- **AND** the archived-board control in its category names its archived count and opens that category's archived-board view
- **AND** the archived board can be opened read-only from there or unarchived back to its category's live list

#### Scenario: Browsing archived boards in a category

- **WHEN** a person opens the archived-board control on General or another category
- **THEN** the page title names that category's archived boards and shows only archived boards in that category
- **AND** a back action returns to the category's live boards
- **AND** an archived board has an Unarchive action when the person may manage boards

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
order, each with a live count and an archived-board control. General SHALL always exist, unchanged
and undeletable, holding boards without a live category. Each board SHALL have one category;
deleting another moves its boards to General. Selecting a category shows its live boards and names
the title. Authorized people create, rename and delete other categories without reordering.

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

- **WHEN** a person opens the archived-board control on any category, including General
- **THEN** only archived boards for that category are listed
- **AND** unarchiving one moves it back to the category's live boards

### Requirement: The command palette reaches workspace destinations

The command palette SHALL offer **Workspace Home**, **Today** and **Files** from anywhere, and
every workspace **Category** (including **General**) and **Label**. Choosing a destination SHALL
open it and close the palette; choosing a category or label SHALL open Workspace Home with that
single live selection, clearing the other selection, archived-board browsing and board-type
filtering. Leaving an open board design draft SHALL still ask for confirmation first.

#### Scenario: Workspace places from anywhere

- **WHEN** a person opens the command palette from a board and chooses Today or Files
- **THEN** that workspace view opens and the palette closes
- **AND** Workspace Home opens the unfiltered live board library

#### Scenario: A category or label from the palette

- **WHEN** a person chooses Engineering or Customer-facing in the command palette
- **THEN** Workspace Home opens with that category or label as its live title and single selection
- **AND** the other selection, archived-board browsing and type filter are cleared

#### Scenario: Leaving a board design draft

- **WHEN** a person chooses a workspace destination while an edit-layout draft is open
- **THEN** the leave-design confirmation appears before the view changes

### Requirement: Workspace page titles carry a place icon

Each workspace page title SHALL show an icon tile beside its text identifying the kind of place:
LayoutGrid for Workspace Home, LayoutTemplate for Templates, CalendarCheck for Today, Paperclip for
Files, Settings for Workspace settings, Archive for a category's archived-board view, Building2 for
a category, and a Tag with the label's colour dot for a label. The icon SHALL be hidden from assistive
technology.

#### Scenario: A category selection title

- **WHEN** a person selects a category on Workspace Home
- **THEN** the title names the category with a Building2 icon beside it

#### Scenario: An archived-board view title

- **WHEN** a person opens a category's archived-board view
- **THEN** the title names that category's archived boards with an Archive icon beside it

#### Scenario: A label selection title

- **WHEN** a person selects a label on Workspace Home
- **THEN** the title names the label with a Tag icon and the label's colour dot beside it

#### Scenario: Built-in workspace views

- **WHEN** a person opens Today, Files or Workspace settings
- **THEN** the title carries the matching CalendarCheck, Paperclip or Settings icon
- **AND** the heading's accessible name is only its title text

### Requirement: Templates has its own page title

When Templates is active the page title SHALL read **Templates** with the LayoutTemplate icon,
regardless of any previous category or label selection. Opening Templates from the rail SHALL
clear the board selection, including archived-board browsing.

#### Scenario: Opening Templates from a category

- **WHEN** a person selects General and then opens Templates from the rail
- **THEN** the page title reads Templates with the LayoutTemplate icon
- **AND** the previous category selection and archived-board browsing are cleared
