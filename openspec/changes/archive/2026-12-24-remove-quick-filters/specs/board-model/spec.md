## ADDED Requirements

### Requirement: An active card filter shows a centered floating notice on the board

While a card filter is active on a team board and the filter drawer is closed, a floating notice
centered at the top of the board SHALL say **Filters active**, state how many cards are shown
against the board's live cards (and the dimmed count in Dim mode), and offer **Clear filters**. It
SHALL stay visible while the drawer is closed, hide while the filter drawer is open, and disappear
when the filter is cleared; with no active filter it SHALL NOT appear.

#### Scenario: Filtering with the drawer closed

- **WHEN** a person applies a card filter and closes the filter drawer
- **THEN** the floating **Filters active** notice stays over the board
- **AND** it is centered horizontally at the top of the board
- **AND** it names the shown count against the board's total cards, and the dimmed count in Dim
  mode

#### Scenario: The drawer is open

- **WHEN** a person opens the Card filters drawer while a filter is active
- **THEN** the floating notice is hidden, leaving the drawer's active-filter bar as the single count
- **AND** closing the drawer shows the notice again

#### Scenario: Switching to Hide

- **WHEN** the person switches the filter mode to **Hide**
- **THEN** the notice states the shown count alone, without the dimmed suffix

#### Scenario: Clearing from the notice

- **WHEN** the person presses **Clear filters** in the notice
- **THEN** the filters are cleared, the notice disappears, and the board shows every card

#### Scenario: A phone touch target

- **WHEN** the notice is shown on a phone
- **THEN** its Clear control is at least 44 px tall and wide

### Requirement: The secondary bar offers only the Filters control

The board's secondary bar SHALL offer **Filters** as one button that opens the Card filters
drawer, with no count badge and no Clear filters button when a filter is active. Clearing lives in
the floating **Filters active** notice and, on a handheld screen, the Board actions sheet.

#### Scenario: Applying a filter

- **WHEN** a person applies a card filter and closes the drawer
- **THEN** no Clear filters button appears in the secondary bar
- **AND** the Filters button keeps its position
- **AND** the floating notice appears centered at the top of the board with Clear filters

#### Scenario: Clearing from the top-centre notice

- **WHEN** the person presses Clear filters in the notice
- **THEN** the filters are cleared, the notice disappears, and the board shows every card

## REMOVED Requirements

### Requirement: An active card filter shows a floating notice on the board

**Reason**: Replaced by the centered notice requirement after removing the Quick filters menu.

**Migration**: No action; the notice keeps its counts and Clear filters control and no longer
waits on a quick menu.

### Requirement: The Filters control embeds a quick status menu

**Reason**: The quick status filter menu is removed; the filter drawer holds all status filters.

**Migration**: Use the status checkboxes in the Card filters drawer opened by **Filters**.

### Requirement: Quick status filters toggle the card filter state

**Reason**: The quick filter menu and its split chevron are removed.

**Migration**: Toggle status filters in the Card filters drawer; the drawer shows the same state.

### Requirement: The secondary bar keeps Filters as its only filter control

**Reason**: Replaced after removing the Quick filters menu.

**Migration**: No action; the secondary bar still adds no Clear filters button.

## MODIFIED Requirements

### Requirement: The Filters control carries no count badge

The board's **Filters** control SHALL show its icon, label and drawer-open state. It SHALL NOT
show a count of active filter categories and its accessible name SHALL be **Filters** whether or
not a filter is active. The drawer's active-filter bar and the closed-drawer floating notice SHALL
carry the card counts.

#### Scenario: A filter is active

- **WHEN** any card filter is active on a wide or handheld board
- **THEN** the Filters button still reads Filters with no number badge
- **AND** its accessible name is Filters
