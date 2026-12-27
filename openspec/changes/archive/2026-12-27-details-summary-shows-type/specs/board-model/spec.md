## MODIFIED Requirements

### Requirement: The Details summary shows populated facts only

The collapsed summary SHALL show **Status & column** (or **Status** where there is no column),
**Priority**, **Type** for a card (with the type's mark, or bare **None** when unset), **Parent**
and **People**, and SHALL add **Tags**, **Target window**, **Due**, **External link** and
**Created by** when those facts have values. Empty optional fields SHALL stay in the expanded
properties grid rather than appearing in the summary.

#### Scenario: A card with summary facts

- **WHEN** a card has status, priority, a type, a parent, people, tags, dates, a link or a creator
- **THEN** each populated fact appears in the summary with its label and value
- **WHEN** an optional fact is cleared
- **THEN** its summary row disappears while the field remains in the expanded properties grid

#### Scenario: A typed card and a card with no type

- **WHEN** a person reads a typed card's collapsed summary
- **THEN** **Type** shows the type's name with its icon or swatch in the type's colour
- **WHEN** the card has type None
- **THEN** **Type** shows bare **None** with no mark

#### Scenario: An initiative summary

- **WHEN** a person reads an initiative's collapsed summary
- **THEN** no Type row is drawn and its editable Kind remains in the expanded properties
