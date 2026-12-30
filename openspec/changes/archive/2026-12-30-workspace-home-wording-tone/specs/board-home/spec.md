## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Templates has its own page title

When Templates is active the page title SHALL read **Templates** with the LayoutTemplate icon,
regardless of any previous category or label selection. Opening Templates from the rail SHALL
clear the board selection.

#### Scenario: Opening Templates from a category

- **WHEN** a person selects Uncategorized and then opens Templates from the rail
- **THEN** the page title reads Templates with the LayoutTemplate icon
- **AND** the previous category selection is cleared
