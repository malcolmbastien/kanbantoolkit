## ADDED Requirements

### Requirement: Saved filters are a click away beside Filters

On a team board with an applicable saved filter, the secondary bar SHALL show **Saved filters** beside
**Filters**, hiding it when none applies. Its menu SHALL list the board's own and shared legacy
presets, checking the one matching the active filters, anchored on a wide window and as a Saved
filters sheet on a phone. Choosing one SHALL apply the whole set and close; **Manage filters…**
SHALL close and open the Card filters drawer. The control SHALL carry no count badge.

#### Scenario: No applicable saved filter

- **WHEN** a board has no saved filter of its own or shared legacy filter
- **THEN** no Saved filters control is drawn in its secondary bar

#### Scenario: Board and shared presets

- **WHEN** the board has its own preset and a boardless preset saved by an older version
- **THEN** both are listed in the menu, and another board's preset is not

#### Scenario: Applying from the menu

- **WHEN** a person chooses a saved filter from the Saved filters menu
- **THEN** its filters replace the active set, the menu closes, and reopening shows its check
- **AND** the next press on the control uses the matching preset's active state

#### Scenario: Managing from the menu

- **WHEN** a person chooses **Manage filters…**
- **THEN** the menu closes and the Card filters drawer opens

#### Scenario: A phone

- **WHEN** a person opens Saved filters on a phone
- **THEN** a menu sheet titled Saved filters lists the same presets and Manage filters…
- **AND** Escape or Close returns to the board

### Requirement: Card filter choices stay selectable before matching work exists

Every defined card filter choice SHALL stay selectable whether or not a card currently matches it:
card types, initiatives, workspace people, Unassigned, priorities, tags, Date created and Time in
lane choices, and status toggles SHALL NOT be dimmed or disabled for a zero count. The assignee
list SHALL name the workspace's people, and a filter whose choices match no current card SHALL
still be savable as a named preset for later work.

#### Scenario: A type with no active cards

- **WHEN** the board defines a card type that no active card currently wears
- **THEN** its filter checkbox is enabled and selecting it narrows to zero cards

#### Scenario: A future priority, tag, status or age filter is saved

- **WHEN** a person selects a priority, tag, status, date-created or time-in-lane choice that
  matches no current card
- **THEN** the choice stays selectable and the set can be saved with a name

#### Scenario: A workspace person with no card here

- **WHEN** the workspace has a person with no card on the current board
- **THEN** that person is listed and selectable in the assignee filter

### Requirement: Cards can be filtered by date created

Card filters SHALL offer a **Date created** choice of Any time, 7+ days old, 14+ days old and 30+
days old, matching cards created at least that many whole days before the current time. It SHALL
compose with the other card filters, count as one active filter, survive in a saved filter, and
read from `?filters=created:<days>`. A card with no usable creation stamp SHALL not match an active
created filter. The Search view's filter block SHALL offer the same **Created** choice.

#### Scenario: A card's creation age

- **WHEN** a card was created 10 days ago
- **THEN** it matches 7+ days old and does not match 14+ days old
- **AND** a card created 3 days ago matches only Any time
- **AND** a card created exactly 7 days ago matches 7+ days old

#### Scenario: A saved or linked created filter

- **WHEN** a filter set with 7+ days old is saved or supplied as `?filters=created:7`
- **THEN** the same active filters and matching cards are read back

#### Scenario: A card without a usable creation stamp

- **WHEN** an active created filter is applied to a card whose creation stamp is not a usable time
- **THEN** that card does not match

#### Scenario: The Search view's Created field

- **WHEN** a person chooses a Created value in the board Search filter block
- **THEN** it applies the same date-created filter and counts it with the other active filters
