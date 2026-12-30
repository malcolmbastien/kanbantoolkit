## RENAMED Requirements

- FROM: `### Requirement: Every board appears once in one flat list`
- TO: `### Requirement: Workspace Home is an organized board library`
- FROM: `### Requirement: The workspace type filter wears the board-type icons`
- TO: `### Requirement: Board kinds own fixed colours and icons`
- FROM: `### Requirement: A board card reads its work quietly`
- TO: `### Requirement: Board cards read work factually and consistently`
- FROM: `### Requirement: A board's description is available from its card`
- TO: `### Requirement: Board descriptions sit in a fixed area on every card`

## MODIFIED Requirements

### Requirement: Workspace Home is an organized board library

Workspace Home SHALL show a left rail with All boards (default), Today, Files, Templates when
permitted, Categories and Labels, and a main area with Favorites and All boards. Every board in a
view SHALL appear once; archived boards stay behind the show-archived control. Cards SHALL use a
2-column Favorites grid and a 3-column All boards grid; List SHALL read the same boards densely.
The page SHALL NOT carry a stats strip, local Filter boards field, Sort or Organize controls.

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
- **THEN** All boards is selected, favourites appear as 2-column cards and all boards as a 3-column grid
- **AND** no workspace statistics bar, Filter boards field, Sort menu or Organize button is present

#### Scenario: Narrowing and clearing

- **WHEN** a person chooses a category and one or more labels
- **THEN** only boards matching both the category and every chosen label remain
- **AND** active filter rows can be removed or cleared together

### Requirement: Board kinds own fixed colours and icons

Team boards SHALL use emerald `#047857` and the Users icon; Program boards sky `#0369a1` and
Network; Portfolio boards violet `#6d28d9` and Layers. Cards, list rows, type filters, template
cards and menus SHALL use that same icon and colour mapping. Categories and labels SHALL NOT reuse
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

- **WHEN** Team, Program and Portfolio boards are shown on cards, List and Templates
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

### Requirement: Board descriptions sit in a fixed area on every card

Each board card and list row SHALL show its description when present in a fixed-height reserved
area, clamped to fit; a board with no description SHALL keep the same dimensions and show no filler
text. Descriptions SHALL NOT be hover-only.

#### Scenario: A described board

- **WHEN** a board has a description
- **THEN** the description sits in the card's reserved area, clamped to its lines
- **AND** the card opens from its name or clickable surface

#### Scenario: An undescribed board

- **WHEN** a board has no description
- **THEN** it shows no filler copy and keeps the same card height as described boards

### Requirement: A board card reads live discovery work separately

A work board's card reading SHALL always include a **Discovery** cell with the amber lightbulb mark,
showing zero when none. Live non-archived discovery options in the board's own discovery flow SHALL
feed it and SHALL NOT enter Open, Blocked or Waiting.

#### Scenario: A board has discovery work

- **WHEN** a work board has live discovery options in its discovery flow
- **THEN** its summary strip shows how many are in Discovery with a lightbulb mark
- **AND** the open, blocked and waiting counts remain delivery-only

#### Scenario: A board has no live discovery work

- **WHEN** a board has no discovery flow, no live option in it, or only archived options
- **THEN** its summary strip shows Discovery 0

#### Scenario: A board with nothing open still shows Discovery work

- **WHEN** a work board has no open delivery work but has live discovery options
- **THEN** its reading shows Open 0 and still shows its Discovery count

### Requirement: A portfolio card reads its objectives and health

A portfolio card SHALL use the same compact card anatomy and a five-cell factual reading strip:
**Objectives**, **On track**, **Watch**, **At risk** and **No coverage**, including zero counts. It
SHALL show no open, blocked or waiting counts and no judgemental summary.

#### Scenario: A portfolio card reads its objectives and health

- **WHEN** a portfolio board has objectives in its focused period
- **THEN** its card shows five factual reading cells matching the portfolio period summary
- **AND** it shows no open, blocked or waiting counts and no “All healthy” wording

#### Scenario: A portfolio with no objectives

- **WHEN** a portfolio board has no objectives in its focused period
- **THEN** its reading shows Objectives 0 with the other factual fields at zero

### Requirement: Search and empty states lead somewhere

Workspace Home SHALL NOT show a local Filter boards field; workspace search stays in the top bar
and command palette. A category/label combination that matches no boards SHALL explain the empty
result and offer **Clear filters**. A workspace with no boards SHALL keep its empty-state guidance.

#### Scenario: Searching by description

- **WHEN** a person searches for words from a board's description in workspace search
- **THEN** that board is found

#### Scenario: A search with no matches

- **WHEN** a search or filter combination leaves no boards
- **THEN** the home explains the empty state
- **AND** offers a way to clear the search or filters

### Requirement: The home tab is a place

The home destination SHALL be a URL place: `tab=templates` names Templates, while the Cards/List
layout, selected category and selected labels restore from the URL on reload and back. Those
reading choices SHALL stay view state and SHALL NOT enter workspace data.

#### Scenario: A Templates link

- **WHEN** a link names `view=boards&tab=templates`
- **THEN** the Templates destination opens
- **AND** a reload keeps that destination

#### Scenario: Sharing a filtered List reading

- **WHEN** a person reloads or returns to a Workspace Home List reading filtered by category and label
- **THEN** the same layout and filters return
- **AND** nothing is written to the workspace

### Requirement: Recent boards live on Today, not Workspace Home

Favourites SHALL render as board cards in the 2-column Favorites grid, not shortcut chips; Recent
boards stay on Today. A workspace with no favourites SHALL show no Favorites section. Favourites
SHALL remain this browser’s own.

#### Scenario: Workspace Home shows favourites only

- **WHEN** a person has a favourite board and recently opened boards
- **THEN** Workspace Home shows Favorites as 2-column cards
- **AND** Workspace Home has no Recent boards section

#### Scenario: Today shows recent boards

- **WHEN** the same person opens Today
- **THEN** Today lists the recent boards in newest-first order

## ADDED Requirements

### Requirement: Categories organize boards by org structure

The rail SHALL list **Categories** with virtual **Unfiled** first, then workspace categories in
creation order. A board SHALL belong to at most one category; a deleted category SHALL leave its
boards in Unfiled. Selecting a category SHALL filter All boards to it. Authorized people SHALL
create, rename and delete categories without move up/down controls.

#### Scenario: Filter by category and delete one

- **WHEN** a person selects a category
- **THEN** All boards narrows to that category, with Unfiled available as the top choice
- **WHEN** an authorized person deletes a category
- **THEN** its boards appear under Unfiled and no remove-loss confirmation removes the boards

### Requirement: Labels add cross-team context

The rail SHALL list **Labels** as coloured filter chips; a board MAY carry any number of labels.
Category and selected labels SHALL filter conjunctively with removable active-filter rows.
Deleting a label SHALL remove it from boards; authorized people SHALL create, rename, recolour and
delete labels without move up/down controls.

#### Scenario: Combining labels with a category

- **WHEN** a person filters by Engineering and Customer-facing
- **THEN** only Engineering boards carrying Customer-facing are shown
- **AND** clearing one chip widens the set without changing the other

### Requirement: Board templates are managed in Workspace Home

Templates SHALL be a left-rail Workspace Home destination when the person may manage templates,
using the existing template editor and use-template flow. Template cards SHALL be compact,
kind-coloured and consistent, showing a kind badge with icon and type words separate from the
template name, a board-design preview, a fixed description area, flow and lane counts, **Use
template**, **Open design** and a menu for Open design, Duplicate, Rename and Delete template.

#### Scenario: Managing templates from the home

- **WHEN** an authorized person opens Templates from the rail
- **THEN** the Templates destination is active and compact template cards are shown
- **AND** choosing Use template, Open design, Duplicate, Rename or Delete template performs the matching action

### Requirement: Workspace Home uses a dense coloured surface

Workspace Home SHALL use tinted canvas and rail surfaces, white compact cards with 3px
kind-coloured accents, a warm-tinted Favorites section, tinted factual reading cells and coloured
label chips. Colour roles SHALL be composed in both light and dark themes without `dark:` variants,
external fonts or tracking.

#### Scenario: Light and dark home

- **WHEN** the same Board cards and List view are drawn in Light and Dark
- **THEN** the same kind accents, reading tints, favourites panel and labels remain readable and semantically distinct
