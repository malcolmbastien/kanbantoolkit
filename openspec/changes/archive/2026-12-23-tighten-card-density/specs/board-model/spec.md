## RENAMED Requirements

- FROM: `### Requirement: Card faces keep 8px horizontal padding`
- TO: `### Requirement: Card faces keep 6px horizontal padding`

## MODIFIED Requirements

### Requirement: Card body and footer spacing is compact

On **Full** a card body SHALL use 6px top and bottom padding with a 4px vertical gap between its
rows. Its blocker callout SHALL use 6px vertical padding; footer and exit-criteria sections SHALL
use 4px top and bottom padding, and a checklist row SHALL use 1px vertical padding. On **Summary**
the title row SHALL use 4px top and bottom padding so the title sits higher between the header and
footer. Wide initiative cards at Full SHALL use the same tight body and footer spacing.

#### Scenario: A Full card

- **WHEN** a Full card is drawn
- **THEN** its body has 6px top and bottom padding and a 4px vertical gap
- **AND** its footer uses 4px top and bottom padding
- **AND** its blocker callout uses 6px vertical padding

#### Scenario: An exit-criteria section

- **WHEN** a Full card shows its exit-criteria checklist
- **THEN** the section has 4px top and bottom padding
- **AND** each checklist row has 1px top and bottom padding

#### Scenario: A Summary card title

- **WHEN** a card is drawn at Summary
- **THEN** its title row has 4px top and bottom padding
- **AND** the title sits higher between the header strip and the footer than before

#### Scenario: A wide initiative at Full

- **WHEN** a wide initiative card is drawn at Full
- **THEN** its body and footer use the same tight spacing as a regular Full card

### Requirement: Card faces keep 6px horizontal padding

Card faces SHALL use 6px left and right padding for the type or kind header strip, the Full and
Summary body rows, footers, the exit-criteria checklist and an external dependency card body. A
Compact row SHALL use 6px on both sides, with its left accent replacing the leading inset where
present. A card's type label, priority marks, title and details SHALL align to that same edge.

#### Scenario: A Full card's sides

- **WHEN** a Full card is drawn
- **THEN** its header strip, body, footer and exit-criteria checklist use 6px left and right padding
- **AND** its type label and priority mark sit 6px from the card's sides

#### Scenario: A Summary card's sides

- **WHEN** a Summary card is drawn
- **THEN** its title row, progress row and footer use 6px left and right padding

#### Scenario: An external dependency card's sides

- **WHEN** an external dependency card is drawn at Full or Summary
- **THEN** its header strip and body use 6px left and right padding

#### Scenario: A plain Compact row's leading edge

- **WHEN** a Compact card without a left accent is drawn
- **THEN** its leading and trailing padding are 6px
