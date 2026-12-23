## MODIFIED Requirements

### Requirement: A blocked card wears the rose surface with a stronger header

On a blocked card, the type cap, icon and name SHALL keep their type colours. The whole surface —
card, body, footer and exit-criteria section — uses rose-50, while the header strip and blocker
callout use rose-100. Hairlines and priority-square border are rose-200, outer border rose-300, and
the **Blocked** pill solid rose. At Compact the blocked mark replaces the type/kind accent: a
rose-100 slice, 4px solid-rose cap and Ban glyph; Mini keeps its tile.

#### Scenario: A blocked card

- **WHEN** a typed card is blocked at Full or Summary
- **THEN** its whole surface, body, footer and exit-criteria section are rose-50
- **AND** its header strip and blocker callout are rose-100 with hairline rose-200
- **AND** its 4px cap, icon and type label keep their type colours
- **AND** its priority-square border is rose-200 when the priority square is shown
- **AND** its outer border is rose-300 and its Blocked pill is solid rose
- **AND** no other warning is drawn on the card

#### Scenario: Blocked at Compact or Mini

- **WHEN** a blocked card is drawn at Compact
- **THEN** its row uses the rose-50 surface and its left accent is rose-100 with a 4px solid-rose cap and Ban glyph
- **AND** the blocked accent replaces the type/kind accent and its icon
- **AND** no separate Blocked pill is drawn, while the accessible name and hover reading keep Blocked, the reason and the type/kind name
- **WHEN** a blocked card is drawn at Mini
- **THEN** the tile keeps its type colour and rose marker

#### Scenario: An unblocked card

- **WHEN** a typed card is not blocked
- **THEN** its header strip and card surface keep their normal type and surface colours
- **AND** its outer border is slate-200

### Requirement: A Compact card embeds its type icon in the tinted left accent

At **Compact**, a non-blocked card with a type icon SHALL draw a 4px saturated cap over a soft-tinted
left accent slice carrying the icon in the header icon tone. An initiative uses its kind's colour
and icon; a kindless one draws no accent. No type label words appear; the name stays in the reading.
A type None or iconless type/kind keeps the 4px edge alone. A blocked card uses the blocked accent
instead. Boundary cards follow the same rule.

#### Scenario: A typed Compact card

- **WHEN** a non-blocked card with a type icon is drawn at Compact detail
- **THEN** its tinted left accent slice carries the type icon in the type's icon tone
- **AND** the 4px saturated cap sits on the accent's left edge
- **AND** the type label words do not appear on the row
- **AND** the type name remains in the row's accessible name and hover reading

#### Scenario: An initiative at Compact

- **WHEN** a non-blocked initiative with a kind icon is drawn at Compact detail
- **THEN** its tinted left accent slice uses the kind's colour tokens and carries the kind icon
- **AND** a kindless initiative draws no accent or icon

#### Scenario: A blocked Compact card

- **WHEN** a card that would otherwise have a type or kind icon is blocked at Compact
- **THEN** the blocked accent replaces the type/kind accent and icon
- **AND** the blocked mark stays in the left accent with no separate Blocked pill

#### Scenario: A Compact card with no icon

- **WHEN** an unblocked Compact card has type None or its type carries no icon
- **THEN** no type icon is drawn beside the accent edge
- **AND** an iconless coloured type or kind keeps the 4px accent edge alone

#### Scenario: A boundary card at Compact

- **WHEN** an external dependency card with a typed identity is drawn at Compact detail
- **THEN** its type icon sits inside its tinted left accent slice
- **AND** the 4px cap bounds that slice on the left
