## MODIFIED Requirements

### Requirement: Discovery wears its own exploratory surface

The Discovery view SHALL wear a warm dot-grid scratchpad canvas, a warm parchment **Discovery Mode** sub-nav bar with a 2px warm-stone bottom stripe and warm ink, its helper note **shape and validate ideas before committing to Delivery**, and dashed column frames, while Delivery stays flat and solid-framed. An over-limit Discovery column SHALL read **Crowded** in violet without rose tape or an alarm icon. Ready to commit SHALL offer **Send to Delivery →** to commit one option or list several.

#### Scenario: Entering Discovery

- **WHEN** a person opens a Team or Program board's Discovery view
- **THEN** the canvas is warm and dotted, the sub-nav bar is warm parchment with a stone stripe and helper note, and the column frames are dashed
- **AND** Ready to commit shows **Send to Delivery →**

#### Scenario: Sending an option

- **WHEN** a ready option is sent with **Send to Delivery →**
- **THEN** it opens the destination picker (or commits to the single destination)
- **AND** Delivery is unchanged except for the committed work
