# board-home Specification

## Purpose

Defines the workspace home: the list of boards, the reading each card carries, and how a person finds one.

## Requirements

### Requirement: Every board appears once in one flat list

The workspace home SHALL list each board exactly once, with its band as a chip and a band filter. The All filter SHALL count the whole filtered list, not the selected band.

#### Scenario: A band is selected

- **WHEN** a person filters the home to Team boards
- **THEN** the visible list narrows to Team boards
- **AND** the All filter's count still describes the whole list it would show

#### Scenario: A board is archived

- **WHEN** a board is archived and the archived toggle is off
- **THEN** it is absent from the list
- **AND** it remains available when archived boards are shown

### Requirement: The workspace type filter wears the board-type icons

The Workspace Home **Filter boards by type** buttons SHALL show each board type's own icon in
that type's colour — Team's Users icon, Program's Network icon and Portfolio's Layers icon —
beside its label and count instead of a colour dot. The All filter SHALL remain text only.

#### Scenario: Reading the type filter

- **WHEN** a person opens Workspace Home with boards
- **THEN** Team shows the Users icon, Program shows the Network icon and Portfolio shows the Layers icon
- **AND** no colour dot is drawn in the filter

#### Scenario: Selecting a type keeps its icon

- **WHEN** a person selects Team in the type filter
- **THEN** the list narrows to Team boards
- **AND** the Team filter keeps its icon and pressed state

### Requirement: A board card reads its work quietly

A board card SHALL carry one muted summary strip of open, blocked and waiting work, derived from the dashboard's attention rules. The strip SHALL pair each count with a small mark; blocked and waiting SHALL appear only when present. The card SHALL NOT carry a progress bar or a second dashboard.

#### Scenario: A board has blocked work

- **WHEN** a board has open work and at least one blocked item
- **THEN** its summary strip names the open and blocked counts with small marks
- **AND** the counts are derived from the board's current work

#### Scenario: A board has no open work

- **WHEN** a board has no open work
- **THEN** its summary strip says **Nothing open**
- **AND** it shows no blocked or waiting count

### Requirement: A board's description is available from its card

A board card SHALL expose the board's description on hover or focus when the description is not empty.

#### Scenario: A described board

- **WHEN** a person points at or focuses the description affordance
- **THEN** the board's description is shown
- **AND** the card does not navigate

#### Scenario: An undescribed board

- **WHEN** a board has no description
- **THEN** it shows no description affordance

### Requirement: Search and empty states lead somewhere

The home search SHALL match a board's name or description. A query or band filter that empties the list SHALL offer a way to clear the search and filters.

#### Scenario: Searching by description

- **WHEN** a person searches for words from a board's description
- **THEN** that board is found

#### Scenario: A search with no matches

- **WHEN** a search or band filter leaves no boards
- **THEN** the home explains the empty state
- **AND** offers Clear search and filters

### Requirement: The home tab is a place

The selected workspace-home tab SHALL be named in the URL and restored on reload.

#### Scenario: A Templates link

- **WHEN** a link names `view=boards&tab=templates`
- **THEN** the Templates tab opens
- **AND** a reload keeps that tab

### Requirement: Recent boards live on Today, not Workspace Home

The Workspace Home Boards tab SHALL keep Favourites shortcuts when it has favourites and SHALL NOT
render Recent boards. Recent boards SHALL be shown on the Today view. Opening a board SHALL still
record the visit once per board, newest first, in this browser.

#### Scenario: Workspace Home shows favourites only

- **WHEN** a person has a favourite board and recently opened boards
- **THEN** Workspace Home shows Favourites
- **AND** Workspace Home has no Recent boards section

#### Scenario: Today shows recent boards

- **WHEN** the same person opens Today
- **THEN** Today lists the recent boards in newest-first order
