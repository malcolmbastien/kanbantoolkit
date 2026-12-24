## ADDED Requirements

### Requirement: A multi-control drawer field is a control group

A card drawer field that holds several controls SHALL be a plain group, not a label that forwards
a press on its caption or empty space to one of its controls. **People**, **Tags** and **External
link** SHALL keep each input and button as its own hit target with its own accessible name.

#### Scenario: Pressing the External link caption

- **WHEN** a person presses the **External link** caption or the space beside its inputs
- **THEN** neither input receives focus from that press
- **AND** the label field, URL field and remove-link control still work on their own
