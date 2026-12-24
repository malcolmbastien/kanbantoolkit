## MODIFIED Requirements

### Requirement: Card filter choices stay selectable before matching work exists

Every defined card filter choice SHALL stay selectable whether or not a card matches it: card types,
initiatives, priorities, tags, Date created, Time in lane and status choices SHALL NOT be dimmed or
disabled for a zero count. The assignee filter SHALL be a searchable picker of workspace people with
removable chips and **Unassigned**, not a permanent checklist; results SHALL cap and ask for typing
to narrow when more match. A filter matching no current card SHALL still be savable as a preset.

#### Scenario: A type with no active cards

- **WHEN** the board defines a card type that no active card currently wears
- **THEN** its filter checkbox is enabled and selecting it narrows to zero cards

#### Scenario: A future priority, tag, status or age filter is saved

- **WHEN** a person selects a priority, tag, status, date-created or time-in-lane choice that
  matches no current card
- **THEN** the choice stays selectable and the set can be saved with a name

#### Scenario: A workspace person with no card here

- **WHEN** the workspace has a person with no card on the current board
- **THEN** searching the assignee filter offers that person and choosing them adds a removable chip
- **AND** no permanent list of every workspace person is drawn in the drawer

#### Scenario: A large directory

- **WHEN** more workspace people match the assignee search than the picker shows at once
- **THEN** the list caps its first page and tells the person to type to narrow the rest
