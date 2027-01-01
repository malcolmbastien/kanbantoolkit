## ADDED Requirements

### Requirement: Hovering an initiative responds through its stack

Hovering an interactive wide initiative at Full or Summary SHALL lift the top card and its back
sheet as one stack: the sheet stays visible, fans out slightly below the card, shares a raised
shadow, and deepens its border; the top card takes the ordinary card hover border. At Compact the
bottom stack cue SHALL deepen on hover. Locked or inert cards SHALL NOT answer hover.

#### Scenario: Hovering a Full or Summary initiative

- **WHEN** a person hovers an interactive wide initiative at Full or Summary
- **THEN** its back sheet stays visible and shifts slightly below the card
- **AND** the sheet shows a raised shadow and a deeper border
- **AND** the top card takes the ordinary card hover border

#### Scenario: Hovering a Compact initiative

- **WHEN** a person hovers an interactive Compact initiative
- **THEN** its bottom stack cue deepens

#### Scenario: A locked initiative stays still

- **WHEN** a person hovers a locked or inert initiative
- **THEN** neither the card nor its stack takes the hover lift
