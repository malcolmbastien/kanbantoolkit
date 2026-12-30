## MODIFIED Requirements

### Requirement: Workspace Home is an organized board library

Workspace Home SHALL show a left rail with All boards (default), Today, Files, Templates when
permitted, Categories and Labels, and a main area with Favorites and All boards. Every board in a
view SHALL appear once; archived boards stay behind the show-archived control. Boards SHALL appear
only as cards: a 2-column Favorites grid and a 3-column All boards grid, with no List view or
layout toggle. The page SHALL NOT carry a stats strip, local Filter boards field, Sort or Organize
controls.

#### Scenario: A band is selected

- **WHEN** a person filters the home to Team boards
- **THEN** the visible list narrows to Team boards
- **AND** the All count still describes the whole list it would show

#### Scenario: A board is archived

- **WHEN** a board is archived and the archived control is off
- **THEN** it is absent from the list
- **AND** it remains available when archived boards are shown

#### Scenario: Opening Workspace Home

- **WHEN** a person opens Workspace Home with favourite and other boards
- **THEN** All boards is selected, favourites appear as 2-column cards and all boards as a 3-column card grid
- **AND** no workspace statistics bar, Filter boards field, Sort menu, Organize button or List toggle is present

#### Scenario: Narrowing and clearing

- **WHEN** a person chooses a category or a label
- **THEN** that single selection replaces the Workspace Home title with its name and shows only its boards
- **AND** choosing the selected choice again returns to Workspace Home

### Requirement: Board kinds own fixed colours and icons

Team boards SHALL use emerald `#047857` and the Users icon; Program boards sky `#0369a1` and
Network; Portfolio boards violet `#6d28d9` and Layers. Cards, type filters, template cards and
menus SHALL use that same icon and colour mapping. Categories and labels SHALL NOT reuse
board-kind colours as their identity.

#### Scenario: Reading the type filter

- **WHEN** a person opens Workspace Home with boards
- **THEN** Team shows Users emerald, Program shows Network sky and Portfolio shows Layers violet
- **AND** no colour dot is drawn in the filter

#### Scenario: Selecting a type keeps its icon

- **WHEN** a person selects Team in the type filter
- **THEN** the list narrows to Team boards
- **AND** the Team filter keeps its icon and pressed state

#### Scenario: Reading the three kinds

- **WHEN** Team, Program and Portfolio boards are shown on cards and Templates
- **THEN** each carries the same icon and colour in every place
- **AND** category rows use a neutral org icon and labels use their own palette-coloured chips

### Requirement: Board cards read work factually and consistently

Every board card SHALL use one compact fixed-height anatomy: a clear kind badge showing its icon
and Team, Program or Portfolio words separate from the board title; a reserved 2-line description
area; a structured reading strip; and a category/labels footer. Only a favourite star and kebab
SHALL be card actions. Work reading shows Open, Blocked, Waiting and Discovery; portfolios show
Objectives, On track, Watch, At risk and No coverage. No verdict copy like “All healthy” appears.

#### Scenario: A board has blocked work

- **WHEN** a board has open work and at least one blocked item
- **THEN** its summary strip names the open and blocked counts with small marks
- **AND** the counts are derived from the board's current work

#### Scenario: A board has no open work

- **WHEN** a board has no open work
- **THEN** its reading shows Open 0
- **AND** it still shows every factual field with zero where it applies

#### Scenario: A work board card

- **WHEN** a Team or Program board with blocked and discovery work is drawn on Workspace Home
- **THEN** its kind badge shows the icon and type words separately from the board title, its reading shows all four factual fields including zeroes, and only star and kebab actions sit on the card

#### Scenario: Two cards, one description

- **WHEN** one card has a description and another has none
- **THEN** both keep the same height and anatomy, the first shows its clamped description and the second reserves the same space with no filler copy

#### Scenario: A long reading label

- **WHEN** a portfolio card reads No coverage in its five-cell strip
- **THEN** the label wraps inside its cell and is never truncated or clipped
- **AND** the cells keep their values aligned across the strip

### Requirement: Board descriptions sit in a fixed area on every card

Each board card SHALL show its description when present in a fixed-height reserved area, clamped to
fit; a board with no description SHALL keep the same dimensions and show no filler text.
Descriptions SHALL NOT be hover-only.

#### Scenario: A described board

- **WHEN** a board has a description
- **THEN** the description sits in the card's reserved area, clamped to its lines
- **AND** the card opens from its name or clickable surface

#### Scenario: An undescribed board

- **WHEN** a board has no description
- **THEN** it shows no filler copy and keeps the same card height as described boards

### Requirement: Search and empty states lead somewhere

Workspace Home SHALL NOT show a local Filter boards field; workspace search stays in the top bar
and command palette. A selection that matches no boards SHALL explain the empty result and offer
**Show all boards**. A workspace with no boards SHALL keep its empty-state guidance.

#### Scenario: Searching by description

- **WHEN** a person searches for words from a board's description in workspace search
- **THEN** that board is found

#### Scenario: A search with no matches

- **WHEN** a search or selection leaves no boards
- **THEN** the home explains the empty state
- **AND** offers a way to clear the search or selection

### Requirement: The home tab is a place

The home destination SHALL be a URL place: `tab=templates` names Templates, while the board-type
choice, selected category and single selected label restore from the URL on reload and back. Those
reading choices SHALL stay view state and SHALL NOT enter workspace data.

#### Scenario: A Templates link

- **WHEN** a link names `view=boards&tab=templates`
- **THEN** the Templates destination opens
- **AND** a reload keeps that destination

#### Scenario: Sharing a filtered List reading

- **WHEN** a person reloads or returns to a Workspace Home selection reading filtered by category or label
- **THEN** the same selection and board-type choice return and the title names the selection
- **AND** nothing is written to the workspace

### Requirement: Categories organize boards by org structure

The rail SHALL list **Categories** with virtual **Unfiled** first, then workspace categories in
creation order, each with its board count in one aligned column. A board SHALL belong to at most
one category; a deleted category SHALL leave its boards in Unfiled. Selecting a category SHALL show
that category's boards and replace the Workspace Home title with its name. Authorized people SHALL
create, rename and delete categories without move up/down controls.

#### Scenario: Filter by category and delete one

- **WHEN** a person selects a category
- **THEN** the title names that category and the cards show that category's boards, with Unfiled available as the top choice
- **WHEN** an authorized person deletes a category
- **THEN** its boards appear under Unfiled and no remove-loss confirmation removes the boards

### Requirement: Labels add cross-team context

The rail SHALL list **Labels** with a colour dot and board count in the same aligned count column
as categories; a board MAY carry any number of labels. Selecting a label SHALL show its tagged
boards, replace the Workspace Home title with its name, and replace any other category or label
selection — labels never multi-select. Deleting a label removes it from boards; authorized people
SHALL create, rename, recolour and delete labels without reordering controls.

#### Scenario: Combining labels with a category

- **WHEN** a person selects a label while a category is selected
- **THEN** the label selection replaces the category, the title names the label and only boards tagged with it remain
- **AND** choosing a second label replaces the first label rather than selecting both

### Requirement: Board templates are managed in Workspace Home

Templates SHALL be a left-rail Workspace Home destination when the person may manage templates,
using the existing template editor and use-template flow. Template cards SHALL be compact and
visually distinct from board cards — a dashed-indigo design-sheet surface with a **Template** mark,
kind badge, flow and lane counts, **Use template**, **Open design** and a menu for Open design,
Duplicate, Rename and Delete template — with no preview block, filler description or template count.

#### Scenario: Managing templates from the home

- **WHEN** an authorized person opens Templates from the rail
- **THEN** the Templates destination is active and compact template cards are shown without a rail count
- **AND** choosing Use template, Open design, Duplicate, Rename or Delete template performs the matching action

#### Scenario: A template card is distinct and compact

- **WHEN** a template card is drawn on Workspace Home
- **THEN** it has a dashed-indigo design-sheet style and a Template mark instead of a board reading strip
- **AND** its height stays compact without an empty description area

### Requirement: Workspace Home uses a dense coloured surface

Workspace Home SHALL use tinted canvas and rail surfaces, white compact cards with 3px
kind-coloured accents, a warm-tinted Favorites section, tinted factual reading cells and coloured
label chips. Colour roles SHALL be composed in both light and dark themes without `dark:` variants,
external fonts or tracking.

#### Scenario: Light and dark home

- **WHEN** the same Board cards and template cards are drawn in Light and Dark
- **THEN** the same kind accents, reading tints, favourites panel and labels remain readable and semantically distinct

### Requirement: Workspace views share the Workspace Home rail

Today, Files and Workspace settings SHALL render inside the same workspace shell and left rail as Workspace Home. The active place SHALL be marked, the foot entry SHALL read **Workspace settings**, and choosing a category or label from another workspace view SHALL open Workspace Home showing that selection.

#### Scenario: Today and Files keep the rail

- **WHEN** a person opens Today or Files
- **THEN** the left rail is present with that place marked as current
- **AND** All boards, Templates when permitted, Categories, Labels and Workspace settings remain reachable

#### Scenario: Workspace settings keeps the rail

- **WHEN** a person opens Workspace settings
- **THEN** the rail is present with Workspace settings marked as current

#### Scenario: A category chosen from Today

- **WHEN** a person chooses a category in the rail while reading Today
- **THEN** Workspace Home opens showing that category as its title and selection
