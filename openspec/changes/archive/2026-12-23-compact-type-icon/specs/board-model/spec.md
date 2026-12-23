## ADDED Requirements

### Requirement: A Compact card shows its type icon beside the left accent

At **Compact** detail a card with a type icon SHALL draw that icon in the type's icon tone beside
the 4px type-coloured left accent edge, using the same icon tone as the Full and Summary header
strip. No type label words SHALL appear on the row. A type None or iconless type SHALL draw no
icon; a boundary card in Compact SHALL follow the same rule.

#### Scenario: A typed Compact card

- **WHEN** a card with a type icon is drawn at Compact detail
- **THEN** its type icon is visible in the type's icon tone beside the left accent edge
- **AND** the type label words do not appear on the row
- **AND** the type name remains in the row's accessible name and hover reading

#### Scenario: A Compact card with no icon

- **WHEN** a Compact card has type None or its type carries no icon
- **THEN** no type icon is drawn beside the accent edge
- **AND** the accent edge remains for a coloured type

#### Scenario: A boundary card at Compact

- **WHEN** an external dependency card with a typed identity is drawn at Compact detail
- **THEN** its type icon sits beside its left accent edge in the type's icon tone
