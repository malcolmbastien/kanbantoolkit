## MODIFIED Requirements

### Requirement: The Details control expands the existing properties in place

Activating the Details summary SHALL keep the read-only summary facts visible and reveal the
existing editable properties fields beneath them. Activating it again SHALL hide the fields and
restore the **Expand** control. The fields SHALL keep their existing controls, order, validation,
disabled states and values.

#### Scenario: Expanding and collapsing the fields

- **WHEN** the person activates the Details summary
- **THEN** the control reads Collapse, the summary facts stay visible, and the full properties fields appear beneath them
- **AND** activating it again hides the fields, restores Expand, and keeps the summary facts visible
- **AND** the toggle keeps the same width and height across both labels

#### Scenario: No duplicate read-only facts while editing

- **WHEN** Details is expanded on a card with a parent, people, tags or dates
- **THEN** the read-only summary facts remain visible above and each editable field appears once beneath it
- **AND** each field keeps its existing value and control
