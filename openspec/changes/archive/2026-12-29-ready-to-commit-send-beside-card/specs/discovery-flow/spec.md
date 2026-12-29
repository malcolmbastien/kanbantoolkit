## MODIFIED Requirements

### Requirement: Discovery wears its own exploratory surface

The Discovery view SHALL wear a warm dot-grid scratchpad canvas, a warm parchment **Discovery Mode**
sub-nav bar with a 2px warm-stone bottom stripe and warm ink, its helper note **shape and validate
ideas before committing to Delivery**, and dashed column frames; Delivery stays flat and
solid-framed. Discovery SHALL use the standard rose **Over WIP limit** hazard and amber **At limit**
WIP readings.

#### Scenario: Entering Discovery

- **WHEN** a person opens a Team or Program board's Discovery view
- **THEN** the canvas is warm and dotted, the sub-nav bar is warm parchment with a stone stripe and helper note, and the column frames are dashed

#### Scenario: Sending an option

- **WHEN** a ready option is sent with its **Send to Delivery →** action
- **THEN** it opens the destination picker (or commits to the single destination)
- **AND** Delivery is unchanged except for the committed work

## ADDED Requirements

### Requirement: Ready to commit sends each option from beside its card

Each option in **Ready to commit** SHALL carry a **Send to Delivery** arrow action to the right of
its card, and the column footer SHALL NOT draw a hand-off button. The action SHALL commit that one
option: it opens the destination picker, or commits at once on a board with one destination. No
option-selection menu SHALL be opened because the action already names the card. Options outside
**Ready to commit** SHALL NOT carry the action, and edit mode, read-only or dimmed context SHALL NOT
offer it.

#### Scenario: Several ready options

- **WHEN** two options sit in Ready to commit
- **THEN** each card has its own **Send to Delivery** action to its right
- **AND** the column has no hand-off button at its foot
- **AND** pressing one card's action sends that card without asking which option

#### Scenario: One ready card on a Program board

- **WHEN** a person presses a ready option's action on a Program board
- **THEN** it commits to the board's single Initiatives flow

#### Scenario: Not ready to send

- **WHEN** an option sits in Ideas or Explore, or the Discovery view is read-only or in edit layout
- **THEN** no per-card Send to Delivery action is drawn for it
