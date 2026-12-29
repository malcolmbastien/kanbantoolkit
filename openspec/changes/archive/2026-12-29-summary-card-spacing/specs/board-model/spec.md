## RENAMED Requirements

- FROM: `### Requirement: Card faces keep tight horizontal padding`
- TO: `### Requirement: Card faces keep 6px horizontal padding`

## MODIFIED Requirements

### Requirement: Card faces keep 6px horizontal padding

Card faces SHALL use 6px left and right padding for the type or category header strip, the Full and Summary body rows, footers, the exit-criteria checklist and an external dependency card body. A Compact row SHALL use 6px on both sides, with its left accent replacing the leading inset where present. A card's type label, priority marks, title and details SHALL align to that same edge.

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

## ADDED Requirements

### Requirement: Summary initiative title spacing

At Summary a wide initiative's title SHALL sit 4px below its **Initiative** label inside the title row.

#### Scenario: A wide initiative at Summary

- **WHEN** a wide initiative card is drawn at Summary
- **THEN** its title has 4px of space below the Initiative label

### Requirement: Summary card footer height

At Summary a card's footer band SHALL use 4px top and bottom padding, keeping its chips and small avatars in one compact row.

#### Scenario: A Summary footer

- **WHEN** a Summary card has a due date, exit-criteria chip or people
- **THEN** its footer band uses 4px top and bottom padding
- **AND** its chips and small avatars stay on one row
