## MODIFIED Requirements

### Requirement: Card filter choices stay selectable before matching work exists

Every defined card filter choice SHALL stay selectable whether or not a card matches it: types,
initiatives, priorities, tags, statuses, Date created, Last updated and Time in lane SHALL NOT be
dimmed or disabled for a zero count. The assignee filter SHALL be a searchable picker with
removable chips and **Unassigned**, capped with a type-to-narrow hint. A filter matching no current
card SHALL still be savable as a preset.

#### Scenario: A type with no active cards

- **WHEN** the board defines a card type that no active card currently wears
- **THEN** its filter checkbox is enabled and selecting it narrows to zero cards

#### Scenario: A future priority, tag, status or age filter is saved

- **WHEN** a person selects a priority, tag, status, date-created, last-updated or time-in-lane
  choice that matches no current card
- **THEN** the choice stays selectable and the set can be saved with a name

#### Scenario: A workspace person with no card here

- **WHEN** the workspace has a person with no card on the current board
- **THEN** searching the assignee filter offers that person and choosing them adds a removable chip
- **AND** no permanent list of every workspace person is drawn in the drawer

#### Scenario: A large directory

- **WHEN** more workspace people match the assignee search than the picker shows at once
- **THEN** the list caps its first page and tells the person to type to narrow the rest

## ADDED Requirements

### Requirement: Cards can be filtered by last updated

Card filters SHALL offer **Last updated** choices of Any time, 7+ days old, 14+ days old and 30+
days old, matching cards last changed at least that many whole days ago. It SHALL count as one
active filter, compose with others, survive a saved filter and read from `?filters=updated:<days>`.
The Search block SHALL offer the same **Last updated** choice. A card with no usable update stamp
SHALL not match an active updated filter.

#### Scenario: A card's update age

- **WHEN** a card was last changed 10 days ago
- **THEN** it matches 7+ days old and does not match 14+ days old
- **AND** a card changed 3 days ago matches only Any time
- **AND** a card changed exactly 7 days ago matches 7+ days old
- **AND** a card created earlier but changed 3 days ago does not match 7+ days old

#### Scenario: A saved or linked updated filter

- **WHEN** a filter set with 7+ days old is saved or supplied as `?filters=updated:7`
- **THEN** the same active filters and matching cards are read back

#### Scenario: A card without a usable update stamp

- **WHEN** an active updated filter is applied to a card whose update stamp is not a usable time
- **THEN** that card does not match

#### Scenario: The Search view's Last updated field

- **WHEN** a person chooses a Last updated value in the board Search filter block
- **THEN** it applies the same last-updated filter and counts it with the other active filters

#### Scenario: A card's last change is the latest recorded update

- **WHEN** a card was created earlier but edited, moved or noted within the week
- **THEN** its last change is that recent update
- **AND** a card written before the update stamp existed reads its newest history entry, resolution,
  filing or creation day
