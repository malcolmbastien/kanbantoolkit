## MODIFIED Requirements

### Requirement: The Details summary shows populated facts only

The collapsed summary SHALL show **Status & column** (or **Status** where there is no column),
**Priority**, **Type** for a card (with the type's mark, or bare **None** when unset), **Category**
for an initiative when set, **Parent** and **People**, and SHALL add **Tags**, **Target start**,
**Target end**, **Due**, **External link** and **Created by** when those facts have values. Empty
optional fields SHALL stay in the expanded properties grid rather than appearing in the summary.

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
- **THEN** no Type row is drawn and its **Category** appears when set

### Requirement: The Details control expands the existing properties in place

Activating the Details summary SHALL hide the read-only summary facts and replace them with the
editable version of the same facts and any unset optional fields. The editable fields SHALL keep
the summary's order and labels, with **Status & column** as one field. Activating it again SHALL
hide the fields and restore the summary facts and **Expand** control.

#### Scenario: Expanding and collapsing the fields

- **WHEN** the person activates the Details summary
- **THEN** the control reads Collapse, the read-only summary facts are hidden, and the editable fields appear in the same order and grouping
- **AND** activating it again hides the fields, restores Expand, and shows the summary facts again
- **AND** the toggle keeps the same width and height across both labels

#### Scenario: No duplicate read-only facts while editing

- **WHEN** Details is expanded on a card with a parent, people, tags or dates
- **THEN** each populated fact appears once as its editable field in the summary's order
- **AND** unset optional fields appear once as additional editable fields
- **AND** no read-only summary facts remain visible above them
