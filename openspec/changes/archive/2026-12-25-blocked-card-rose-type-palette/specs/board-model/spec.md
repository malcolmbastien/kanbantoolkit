## MODIFIED Requirements

### Requirement: A blocked card wears the rose surface with a stronger header

On a blocked card, the blocked state SHALL own the rose palette: a solid-rose-700 4px cap, rose-100 header strip, and rose-800 type/kind icon and label ink, while keeping the type/kind glyph and name visible. The card, body, footer and exit criteria use rose-50, with rose-200 hairlines and priority border, rose-300 outer border, rose-100 callout and a solid rose **Blocked** pill. Compact keeps its blocked accent; Mini keeps its type tile and rose marker.

#### Scenario: A blocked card

- **WHEN** a typed card is blocked at Full or Summary
- **THEN** its whole surface, body, footer and exit-criteria section are rose-50
- **AND** its header strip and blocker callout are rose-100 with hairline rose-200
- **AND** its 4px cap is solid-rose-700 and its type icon and label ink are rose-800
- **AND** its type name and icon glyph remain visible
- **AND** its priority-square border is rose-200 when the priority square is shown
- **AND** its outer border is rose-300 and its Blocked pill is solid rose
- **AND** no other warning is drawn on the card

#### Scenario: Blocked at Compact or Mini

- **WHEN** a blocked card is drawn at Compact
- **THEN** its row uses the rose-50 surface and its left accent is rose-200 with a rose-300 divider, 4px solid-rose-700 cap and rose-800 Ban glyph
- **AND** the blocked accent replaces the type/kind accent and its icon
- **AND** no separate Blocked pill is drawn, while the accessible name and hover reading keep Blocked, the reason and the type/kind name
- **WHEN** a blocked card is drawn at Mini
- **THEN** the tile keeps its type colour and rose marker

#### Scenario: An unblocked card

- **WHEN** a typed card is not blocked
- **THEN** its header strip and card surface keep their normal type and surface colours
- **AND** its outer border is slate-200
