## RENAMED Requirements

- FROM: `### Requirement: A Compact card shows its type icon beside the left accent`
- TO: `### Requirement: A Compact card embeds its type icon in the tinted left accent`

## MODIFIED Requirements

### Requirement: A Compact card embeds its type icon in the tinted left accent

At **Compact** detail a card with a type icon SHALL draw a left accent made of the 4px saturated
type cap and a soft type-tinted slice carrying the icon in the type's icon tone, using the Full and
Summary header tokens. No type label words appear on the row; the type name stays in the reading.
A type None or iconless type draws no icon; an iconless coloured type keeps the 4px edge alone. A
boundary card at Compact SHALL follow the same rule.

#### Scenario: A typed Compact card

- **WHEN** a card with a type icon is drawn at Compact detail
- **THEN** its tinted left accent slice carries the type icon in the type's icon tone
- **AND** the 4px saturated cap sits on the accent's left edge
- **AND** the type label words do not appear on the row
- **AND** the type name remains in the row's accessible name and hover reading

#### Scenario: A Compact card with no icon

- **WHEN** a Compact card has type None or its type carries no icon
- **THEN** no type icon is drawn beside the accent edge
- **AND** an iconless coloured type keeps the 4px accent edge alone

#### Scenario: A boundary card at Compact

- **WHEN** an external dependency card with a typed identity is drawn at Compact detail
- **THEN** its type icon sits inside its tinted left accent slice
- **AND** the 4px cap bounds that slice on the left
