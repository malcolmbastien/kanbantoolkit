## ADDED Requirements

### Requirement: Card warnings align labels and reasons in two columns

A card's drawer warning box and its parent-initiative warning box SHALL draw each warning as one
two-column row: a bounded label column (`8rem`) whose warning chip wraps inside it, and a flexible
reason column whose text and named warning references wrap inside the box. Labels SHALL share one
left edge and reasons SHALL share one left edge down the box, with each chip and reason starting on
the same row top. A warning of any length SHALL NOT widen the box or overflow a row.

#### Scenario: Reading several card warnings

- **WHEN** a person opens a card carrying several warnings with different labels and reason lengths
- **THEN** every warning chip starts at the same left edge and every reason starts at the same left edge beside it
- **AND** each chip and its reason share the top of their row

#### Scenario: A warning of any length

- **WHEN** a card warning has a long reason naming a long dependency or blocker
- **THEN** the reason and the named reference wrap within the reason column
- **AND** the warning row and warning box do not overflow or widen

#### Scenario: A parent warning

- **WHEN** a card shows findings under From the parent initiative
- **THEN** those rows use the same aligned two-column layout
