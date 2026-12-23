## MODIFIED Requirements

### Requirement: A blocked card keeps its type channel and a white body

On a blocked, incomplete card, the 4px cap, icon and type name SHALL keep the card's type colours,
while the header strip background shifts to the rose-50 red tint (the themed rose-50 token) and its
hairline to rose-200. The outer border SHALL be rose-300, any priority square's border rose-200, and
the body and footer SHALL stay white. The rose wash sits on the header strip, **Blocked** pill and
blocker callout.

#### Scenario: A blocked card

- **WHEN** a typed card is blocked
- **THEN** its header strip background is rose-50 with a rose-200 hairline
- **AND** its 4px cap, icon and type label keep their type colours
- **AND** its priority-square border is rose-200 when the priority square is shown
- **AND** its outer border is rose-300
- **AND** its body and footer stay white, with the rose wash on the header strip, Blocked pill and rose-50 blocker callout
- **AND** no other warning is drawn on the card

#### Scenario: An unblocked card

- **WHEN** a typed card is not blocked
- **THEN** its header strip keeps its type tint and hairline
- **AND** its outer border is slate-200
- **AND** its body is white with a slate-100 hairline above the footer
