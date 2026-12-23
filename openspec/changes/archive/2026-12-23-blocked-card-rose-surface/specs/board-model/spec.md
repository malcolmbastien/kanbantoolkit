## RENAMED Requirements

- FROM: `### Requirement: A blocked card keeps its type channel and a white body`
- TO: `### Requirement: A blocked card wears the rose surface with a stronger header`

## MODIFIED Requirements

### Requirement: A blocked card wears the rose surface with a stronger header

On a blocked, incomplete card, the type cap, icon and name SHALL keep their type colours. The
card's whole surface — card, body, footer and exit-criteria section — SHALL use rose-50, while the
header strip and blocker callout use the stronger rose-100. Hairlines and the priority-square border
SHALL be rose-200, the outer border rose-300, and the **Blocked** pill solid rose. A blocked Compact
row takes the rose-50 surface; Mini keeps its type tile.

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
- **THEN** the row takes the rose-50 surface and keeps its type-coloured left accent
- **WHEN** a blocked card is drawn at Mini
- **THEN** the tile keeps its type colour and rose marker

#### Scenario: An unblocked card

- **WHEN** a typed card is not blocked
- **THEN** its header strip and card surface keep their normal type and surface colours
- **AND** its outer border is slate-200
