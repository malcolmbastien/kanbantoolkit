## REMOVED Requirements

### Requirement: Card warnings align labels and reasons in two columns

**Reason**: The card warning box uses stacked rows so long labels never crowd the explanation.

**Migration**: See **Card warnings stack each pill above its reason with dividers**.

## ADDED Requirements

### Requirement: Card warnings stack each pill above its reason with dividers

A card's drawer warning box and its parent-initiative warning box SHALL stack each warning as a
pill above its explanation, all sharing one left edge. Rows after the first SHALL carry a subtle
divider with padding above the next pill, and long reasons or named warning references SHALL wrap
inside the box without widening it.

#### Scenario: Reading several card warnings

- **WHEN** a person opens a card carrying several warnings with different labels and reason lengths
- **THEN** each warning pill sits above its explanation at the same left edge as the reasons
- **AND** a subtle divider with padding separates each later warning

#### Scenario: A warning of any length

- **WHEN** a card warning has a long reason naming a long dependency or blocker
- **THEN** the explanation and the named reference wrap inside the warning box
- **AND** the warning row and warning box do not overflow or widen

#### Scenario: A parent warning

- **WHEN** a card shows findings under From the parent initiative
- **THEN** those warnings use the same stacked pill-above-reason rows with dividers
