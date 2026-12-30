## ADDED Requirements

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
