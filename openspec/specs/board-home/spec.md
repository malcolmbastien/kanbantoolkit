# board-home Specification

## Purpose

Defines the workspace home: the list of boards, the reading each card carries, and how a person finds one.

## Requirements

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

### Requirement: Categories organize boards by org structure

The rail SHALL list **Categories** with virtual **Uncategorized** first, then workspace categories
in creation order, each with its board count in one aligned column. A board SHALL belong to at
most one category; a deleted category SHALL leave its boards in Uncategorized. Selecting a
category SHALL show that category's boards and replace the Workspace Home title with its name.
Authorized people SHALL create, rename and delete categories without move up/down controls.

#### Scenario: Filter by category and delete one

- **WHEN** a person selects a category
- **THEN** the title names that category and the cards show that category's boards, with Uncategorized available as the top choice
- **WHEN** an authorized person deletes a category
- **THEN** its boards appear under Uncategorized and no remove-loss confirmation removes the boards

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
using the existing editor and flow. Template cards SHALL be compact blue blueprint sheets —
graph-paper surface, inset plate line, **Template** mark, kind badge, flow/lane counts, quiet
**Open design** — with **Use template**, Open design, Duplicate, Rename and Delete in the menu.
They SHALL NOT repeat a primary Use template button on every card or show preview blocks, filler
copy or counts.

#### Scenario: Managing templates from the home

- **WHEN** an authorized person opens Templates from the rail
- **THEN** the Templates destination is active and compact blueprint template cards are shown without a rail count
- **AND** choosing Use template in the preview or menu, Open design, Duplicate, Rename or Delete template performs the matching action

#### Scenario: A template card is distinct and compact

- **WHEN** a template card is drawn on Workspace Home
- **THEN** it has a blue graph-paper blueprint surface with an inset plate line, a Template mark and no board reading strip
- **AND** it has no heavy Use template button and stays compact without an empty description area

### Requirement: Workspace Home uses a dense coloured surface

Workspace Home SHALL use tinted canvas and rail surfaces, white compact cards with 3px
kind-coloured accents, a warm-tinted Favorites section, tinted factual reading cells and coloured
label chips. Colour roles SHALL be composed in both light and dark themes without `dark:` variants,
external fonts or tracking.

#### Scenario: Light and dark home

- **WHEN** the same Board cards and template cards are drawn in Light and Dark
- **THEN** the same kind accents, reading tints, favourites panel and labels remain readable and semantically distinct

### Requirement: The command palette reaches workspace destinations

The command palette SHALL offer **Workspace Home**, **Today** and **Files** from anywhere, and
every workspace **Category** (including **Uncategorized**) and **Label**. Choosing a destination
SHALL open it and close the palette; choosing a category or label SHALL open Workspace Home with
that single selection, clearing the other selection and board-type filtering. Leaving an open board
design draft SHALL still ask for confirmation first.

#### Scenario: Workspace places from anywhere

- **WHEN** a person opens the command palette from a board and chooses Today or Files
- **THEN** that workspace view opens and the palette closes
- **AND** Workspace Home opens the unfiltered board library

#### Scenario: A category or label from the palette

- **WHEN** a person chooses Engineering or Customer-facing in the command palette
- **THEN** Workspace Home opens with that category or label as its title and single selection
- **AND** the other selection is cleared

#### Scenario: Leaving a board design draft

- **WHEN** a person chooses a workspace destination while an edit-layout draft is open
- **THEN** the leave-design confirmation appears before the view changes

### Requirement: The command palette reaches the open board's views

While a board surface is on screen, the command palette SHALL offer every view that board offers
from `boardViews`, including the **Discovery** and **Delivery** flows on Team and Program boards
and the **Search** view on a Portfolio. The board views SHALL be omitted while a workspace view is
on screen.

#### Scenario: Every board view and flow

- **WHEN** a person opens the command palette on a Team board
- **THEN** Discovery, Delivery, Dashboard, Timeline, Planning, Flow, Work map, Archive and Search are offered
- **AND** choosing Discovery or Delivery switches the board to that flow

#### Scenario: Program and portfolio boards

- **WHEN** a person opens the command palette on a Program board
- **THEN** Discovery, Delivery and the board's shared views are offered without Work map
- **AND** a Portfolio offers only Search

#### Scenario: No board views on a workspace view

- **WHEN** a person opens the command palette on Today, Files or Workspace Home
- **THEN** no board view or flow command is offered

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

### Requirement: Workspace screens preload behind a shell placeholder

Today and Files SHALL warm their code after the shared workspace shell has settled and when their
rail entries are hovered, focused or pressed. While any workspace screen's code is still arriving,
the main region SHALL show a shell-shaped placeholder with the workspace rail and page shape
instead of a blank area. A screen whose code has finished warming SHALL render on its first pass
without another loading gap.

#### Scenario: Opening Today after the shell settles

- **WHEN** a person opens Workspace Home and, after the shell has settled, chooses Today in the rail
- **THEN** the Today view opens with its rail and panels visible
- **AND** the previous screen's rail does not disappear for a blank loading region

#### Scenario: A cold workspace view still keeps its shape

- **WHEN** a person opens Files or Workspace settings directly before its code has loaded
- **THEN** the placeholder shows the workspace rail and the page's content shape
- **AND** the real view replaces it in place once its code arrives

### Requirement: Workspace settings presents a workspace overview

Workspace settings SHALL carry the heading **Workspace settings** and its tabs. A workspace administrator SHALL see the Workspace tab as two columns: **This workspace** and **Workspace data** on the left, and **At a glance** factual counts plus **Recent snapshots** on the right. The demo and roles without workspace administration SHALL keep only their permitted tabs.

#### Scenario: A workspace administrator opens Workspace settings

- **WHEN** a workspace administrator signs in and opens Workspace settings
- **THEN** the Workspace tab shows This workspace, Workspace data, At a glance and Recent snapshots
- **AND** At a glance shows Boards, Cards, Initiatives and People counts and Recent snapshots offers Restore

#### Scenario: The demo opens Workspace settings

- **WHEN** a person using the browser-only demo opens Workspace settings
- **THEN** it shows Snapshots and Workspace data tabs without a Workspace tab
- **AND** the heading reads Workspace settings

#### Scenario: A workspace name is saved

- **WHEN** a workspace administrator changes the name in This workspace and saves
- **THEN** the saved confirmation appears and the new name survives a reload

### Requirement: Workspace page titles carry a place icon

Each workspace page title SHALL show an icon tile beside its text identifying the kind of place:
LayoutGrid for Workspace Home, LayoutTemplate for Templates, CalendarCheck for Today, Paperclip for
Files, Settings for Workspace settings, Building2 for a category, FileText for Uncategorized, and a
Tag with the label's colour dot for a label. The icon SHALL be hidden from assistive technology.

#### Scenario: A category selection title

- **WHEN** a person selects a category on Workspace Home
- **THEN** the title names the category with a Building2 icon beside it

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
clear the board selection.

#### Scenario: Opening Templates from a category

- **WHEN** a person selects Uncategorized and then opens Templates from the rail
- **THEN** the page title reads Templates with the LayoutTemplate icon
- **AND** the previous category selection is cleared
