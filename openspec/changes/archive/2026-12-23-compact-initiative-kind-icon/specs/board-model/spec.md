## MODIFIED Requirements

### Requirement: A Compact card embeds its type icon in the tinted left accent

At **Compact**, a card with a type icon SHALL draw a left accent of the 4px saturated cap and a
soft-tinted slice carrying the icon in the header icon tone. An initiative SHALL use its kind's
colour and icon in the same way; a kindless initiative draws no accent or icon. No label words
appear on the row; the name stays in the reading. A type None or iconless type/kind draws no icon,
keeping the 4px edge alone for a coloured one. Boundary cards follow the same rule.

#### Scenario: A typed Compact card

- **WHEN** a card with a type icon is drawn at Compact detail
- **THEN** its tinted left accent slice carries the type icon in the type's icon tone
- **AND** the 4px saturated cap sits on the accent's left edge
- **AND** the type label words do not appear on the row
- **AND** the type name remains in the row's accessible name and hover reading

#### Scenario: An initiative at Compact

- **WHEN** an initiative with a kind icon is drawn at Compact detail
- **THEN** its tinted left accent slice uses the kind's colour tokens and carries the kind icon
- **AND** a kindless initiative draws no accent or icon

#### Scenario: A Compact card with no icon

- **WHEN** a Compact card has type None or its type carries no icon
- **THEN** no type icon is drawn beside the accent edge
- **AND** an iconless coloured type or kind keeps the 4px accent edge alone

#### Scenario: A boundary card at Compact

- **WHEN** an external dependency card with a typed identity is drawn at Compact detail
- **THEN** its type icon sits inside its tinted left accent slice
- **AND** the 4px cap bounds that slice on the left
