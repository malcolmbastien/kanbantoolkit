## ADDED Requirements

### Requirement: The Filters control embeds a quick status menu

The board's secondary-bar **Filters** control SHALL be a split control: its main button SHALL keep
the accessible name **Filters** and open the Card filters drawer, while an embedded chevron SHALL
have the accessible name **Quick filters** and open a menu of the common status filters. The menu
SHALL offer **Blocked**, **Overdue**, **Due soon**, **Late start** and **Unowned** as checkable
items reflecting the same filter state as the drawer.

#### Scenario: Opening the menu

- **WHEN** a person activates the chevron beside Filters on a wide or handheld board
- **THEN** a **Quick filters** menu appears anchored within the viewport
- **AND** it lists Blocked, Overdue, Due soon, Late start and Unowned as checkable items

### Requirement: Quick status filters toggle the card filter state

Choosing a quick status filter SHALL toggle that filter through the same state as the drawer,
apply it immediately, and keep the menu open. The drawer SHALL show the same state. The menu SHALL
close on Escape, outside click, scroll, resize, drawer open, board switch or Edit layout; Escape
SHALL restore focus to the chevron. Opening it over the drawer SHALL close the drawer. Arrows, Home
and End SHALL move between items.

#### Scenario: Applying two quick filters

- **WHEN** a person chooses Late start and then Unowned in the quick menu
- **THEN** both items read checked and the menu remains open
- **AND** the board dims non-matching cards by the active display mode
- **AND** opening the filter drawer shows both status filters checked

#### Scenario: Closing the menu

- **WHEN** the quick menu is open and the person presses Escape
- **THEN** the menu closes and focus returns to the chevron
- **WHEN** the person clicks outside the menu
- **THEN** the menu closes without changing the filters

#### Scenario: Opening from the drawer

- **WHEN** the filter drawer is open and the person activates Quick filters
- **THEN** the drawer closes and the quick menu opens

#### Scenario: A phone touch target

- **WHEN** the quick menu is shown on a coarse pointer
- **THEN** every item is at least 44 px tall and wide

## MODIFIED Requirements

### Requirement: The Filters control carries no count badge

The board's **Filters** control SHALL show its main button's icon, label and drawer-open state
plus an embedded chevron for quick status filters. The main button SHALL NOT show a count of active
filter categories and its accessible name SHALL be **Filters** whether or not a filter is active.
The chevron MAY show its own active state. The drawer's active-filter bar and the closed-drawer
floating notice SHALL carry the card counts.

#### Scenario: A filter is active

- **WHEN** any card filter is active on a wide or handheld board
- **THEN** the main Filters button still reads Filters with no number badge
- **AND** its accessible name is Filters
