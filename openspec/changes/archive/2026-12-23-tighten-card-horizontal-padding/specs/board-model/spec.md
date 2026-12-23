## MODIFIED Requirements

### Requirement: Card body and footer spacing is compact

On **Full** a card body SHALL use 8px top and bottom padding with a 6px vertical gap between its
rows. Its blocker callout SHALL use 6px vertical padding; footer and exit-criteria sections SHALL
use 6px top padding and 8px bottom padding. On **Summary** the title row SHALL use 4px top and
bottom padding so the title sits higher between the header and footer. Wide initiative cards at
Full SHALL use the same tight body and footer spacing.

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

## ADDED Requirements

### Requirement: Card faces keep 8px horizontal padding

Card faces SHALL use 8px left and right padding for the type or kind header strip, the Full and
Summary body rows, footers, the exit-criteria checklist and an external dependency card body. A
Compact row without a left accent SHALL use 8px leading padding and keep its tighter trailing
inset. A card's type label, priority marks, title and details SHALL align to that same edge.

#### Scenario: A Full card's sides

- **WHEN** a Full card is drawn
- **THEN** its header strip, body, footer and exit-criteria checklist use 8px left and right padding
- **AND** its type label and priority mark sit 8px from the card's sides

#### Scenario: A Summary card's sides

- **WHEN** a Summary card is drawn
- **THEN** its title row, progress row and footer use 8px left and right padding

#### Scenario: An external dependency card's sides

- **WHEN** an external dependency card is drawn at Full or Summary
- **THEN** its header strip and body use 8px left and right padding

#### Scenario: A plain Compact row's leading edge

- **WHEN** a Compact card without a left accent is drawn
- **THEN** its leading padding is 8px and its trailing inset stays tighter
