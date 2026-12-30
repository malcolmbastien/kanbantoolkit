## MODIFIED Requirements

### Requirement: Workspace page titles carry a place icon

Each workspace page title SHALL show an icon tile beside its text identifying the place:
LayoutGrid for Workspace Home, LayoutTemplate for Templates, CalendarCheck for Today, Paperclip for
Files, Settings for Workspace settings, Archive for the archived-board view, Building2 for a
category, and a Tag with the label's colour dot for a label. The icon SHALL be hidden from assistive
technology; the title SHALL use the largest display type step on the page.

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

#### Scenario: The page title leads the type scale

- **WHEN** a workspace page renders its title beside section headings, cards and controls
- **THEN** the title's font size is larger than every other text size on that page
