## MODIFIED Requirements

### Requirement: The Details control expands the existing properties in place

Activating the Details summary SHALL hide the read-only summary facts and replace them with the
existing editable properties fields beneath the Details header. Activating it again SHALL hide the
fields and restore the summary facts and **Expand** control. The fields SHALL keep their existing
controls, order, validation, disabled states and values.

#### Scenario: Expanding and collapsing the fields

- **WHEN** the person activates the Details summary
- **THEN** the control reads Collapse, the read-only summary facts are hidden, and the full properties fields are visible in their place
- **AND** activating it again hides the fields, restores Expand, and shows the summary facts again
- **AND** the toggle keeps the same width and height across both labels

#### Scenario: No duplicate read-only facts while editing

- **WHEN** Details is expanded on a card with a parent, people, tags or dates
- **THEN** each such fact appears once as its editable field
- **AND** the collapsed summary version of that fact is not shown above it
