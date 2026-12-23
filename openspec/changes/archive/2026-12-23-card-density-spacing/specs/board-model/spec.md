## ADDED Requirements

### Requirement: Card body and footer spacing is compact

On **Full** a card body SHALL use 8px top and bottom padding (12px sides) with a 6px vertical gap
between its rows. Its blocker callout SHALL use 6px vertical padding; footer and exit-criteria
sections SHALL use 6px top padding and 8px bottom padding. On **Summary** the title row SHALL use
4px top and bottom padding so the title sits higher between the header and footer. Wide initiative
cards at Full SHALL use the same tight body and footer spacing.

#### Scenario: A Full card

- **WHEN** a Full card is drawn
- **THEN** its body has 8px top and bottom padding and a 6px vertical gap
- **AND** its footer uses 6px top padding and 8px bottom padding
- **AND** its blocker callout uses 6px vertical padding

#### Scenario: A Summary card title

- **WHEN** a card is drawn at Summary
- **THEN** its title row has 4px top and bottom padding
- **AND** the title sits higher between the header strip and the footer than before

#### Scenario: A wide initiative at Full

- **WHEN** a wide initiative card is drawn at Full
- **THEN** its body and footer use the same tight spacing as a regular Full card
