## MODIFIED Requirements

### Requirement: Discovery wears its own exploratory surface

The Discovery view SHALL wear a warm dot-grid scratchpad canvas, a warm parchment sub-nav bar with
a 2px warm-stone bottom stripe and warm ink, and dashed column frames; it SHALL show no Discovery
Mode label or helper note. Delivery stays flat and solid-framed. Discovery SHALL use the standard
rose Over WIP limit hazard and amber At limit WIP readings.

#### Scenario: Entering Discovery

- **WHEN** a person opens a Team or Program board's Discovery view
- **THEN** the canvas is warm and dotted, the sub-nav bar is warm parchment with a stone stripe and no Discovery Mode label or helper note, and the column frames are dashed

#### Scenario: Sending an option

- **WHEN** a ready option is sent with its **Send to Delivery →** action
- **THEN** it opens the destination picker (or commits to the single destination)
- **AND** Delivery is unchanged except for the committed work
