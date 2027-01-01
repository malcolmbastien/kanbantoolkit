## MODIFIED Requirements

### Requirement: Workspace Home is an organized board library

Workspace Home SHALL show a left rail (All boards, Today, Files, Templates when permitted,
Categories, Labels) and a main area (Favorites, All boards). Every live board SHALL appear once.
Archived boards SHALL open from an **Archived** button on the type-filter row only in a category,
never from rail controls, All boards or labels. Boards SHALL appear only as cards: 2-column
Favorites, 3-column All boards, with no stats strip, local search, Sort, Organize or layout toggle.

#### Scenario: A band is selected

- **WHEN** a person filters the home to Team boards
- **THEN** the visible list narrows to Team boards
- **AND** the All count still describes the whole list it would show

#### Scenario: A board is archived

- **WHEN** a board is archived
- **THEN** it leaves the live board list and favourites
- **AND** its category's Archived button names the category's archived count and opens that category's archived view
- **AND** the archived board can be opened read-only from there or unarchived back to the live list

#### Scenario: Browsing archived boards in a category

- **WHEN** a person selects Engineering and presses the Archived button on the type-filter row
- **THEN** the page title names Engineering's archived boards and shows only archived boards in that category and selected band
- **AND** a back action returns to Engineering's live boards
- **AND** an archived board has an Unarchive action when the person may manage boards

#### Scenario: Browsing all archived boards

- **WHEN** a person is on All boards or selects a label
- **THEN** no Archived button appears on the type-filter row
- **AND** archived boards do not appear in the live card list

#### Scenario: Opening Workspace Home

- **WHEN** a person opens Workspace Home with favourite and other boards
- **THEN** All boards is selected, favourites appear as 2-column cards and all boards as a 3-column card grid
- **AND** no Archived button appears while All boards is selected
- **AND** no workspace statistics bar, Filter boards field, Sort menu, Organize button or List toggle is present

#### Scenario: Narrowing and clearing

- **WHEN** a person chooses a category or a label
- **THEN** that single selection replaces the Workspace Home title with its name and shows only its live boards
- **AND** choosing the selected choice again returns to Workspace Home

### Requirement: Workspace page titles carry a place icon

Each workspace page title SHALL show an icon tile beside its text identifying the place:
LayoutGrid for Workspace Home, LayoutTemplate for Templates, CalendarCheck for Today, Paperclip for
Files, Settings for Workspace settings, Archive for a category's archived-board view, Building2 for
a category, and a Tag with the label's colour dot for a label. The icon SHALL be hidden from
assistive technology; the title SHALL use the largest display type step on the page.

#### Scenario: A category selection title

- **WHEN** a person selects a category on Workspace Home
- **THEN** the title names the category with a Building2 icon beside it

#### Scenario: An archived-board view title

- **WHEN** a person opens a category's archived-board view from the Archived button
- **THEN** the title names that category's archived boards with an Archive icon beside it

#### Scenario: A label selection title

- **WHEN** a person selects a label on Workspace Home
- **THEN** the title names the label with a Tag icon and the label's colour dot beside it

#### Scenario: Built-in workspace views

- **WHEN** a person opens Today, Files or Workspace settings
- **THEN** the title carries the matching CalendarCheck, Paperclip or Settings icon
- **AND** the heading's accessible name is only its title text

#### Scenario: The page title leads the type scale

- **WHEN** a workspace page renders its title beside section headings, cards and controls
- **THEN** the title's font size is larger than every other text size on that page

### Requirement: The Home filter row and rail stay readable and Archived toggles back

Workspace Home's type-filter buttons (**All**, **Team**, **Program**, **Portfolio**, and
**Archived** when a category is selected) SHALL use body-size labels. **Archived** SHALL appear
only in a category, show its archived-board count, and become **Back to <category>** while
archived boards are shown. The desktop rail SHALL show category and label names in full, with a
tooltip only for genuinely longer names.

#### Scenario: The Archived button counts and transforms

- **WHEN** a person selects a category and archives one of its boards
- **THEN** the Archived button shows a counter including zero before and the new count after
- **AND** pressing it while archived changes its label to Back to <category>
- **AND** pressing that Back to button returns to the category's live boards

#### Scenario: Filter row readability

- **WHEN** a person reads the All, Team, Program, Portfolio and, in a category, Archived buttons
- **THEN** each uses the body text size rather than the micro size
- **AND** Archived is on the same row at the right of the type filters

#### Scenario: Rail names are readable

- **WHEN** the rail shows workspace categories and labels on a desktop width
- **THEN** ordinary names such as Engineering, Customer Success, Finance & Operations, Customer-facing and Q4 planning are not clipped
