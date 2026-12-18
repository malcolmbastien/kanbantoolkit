## ADDED Requirements

### Requirement: Mini carries one status dot

A Mini tile SHALL draw at most one status dot, in the tile's top-right corner: orange-amber for a warning and rose-red when the card itself is blocked. When both are true, the blocked dot SHALL be the only one drawn; no warning marker SHALL appear beside it or in another corner. Hover, focus and accessible readings SHALL keep the reasons for either tone. The dot SHALL NOT change which facts warn.

#### Scenario: A Mini tile with a warning only

- **WHEN** a card that is not blocked carries one or more warnings at Mini detail
- **THEN** its tile shows one orange-amber status dot in the top-right corner
- **AND** its hover and accessible readings give the reasons

#### Scenario: A blocked Mini tile with warnings

- **WHEN** a card is blocked and also carries a warning at Mini detail
- **THEN** its tile shows one rose-red blocker dot in the top-right corner
- **AND** no warning marker is drawn beside it or in another corner
- **AND** its hover and accessible readings still give the blocked and warning reasons
