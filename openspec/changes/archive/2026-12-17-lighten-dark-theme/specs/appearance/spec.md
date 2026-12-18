## ADDED Requirements

### Requirement: The dark theme lifts cards clear of their columns

In the dark theme the page's grounds and surfaces SHALL be lighter than the previous near-black
set, and a card's surface SHALL be visibly lighter than the column surface it sits in. The dark
hierarchy SHALL stay ground below column below card. Cells, bands, borders, chips and text SHALL
remain distinguishable, and text and signal colours SHALL keep the existing contrast floor.

#### Scenario: A card in its column

- **WHEN** a board is drawn in the dark theme
- **THEN** the card surface is lighter than the ground and lighter than the column behind it
- **AND** the card's title remains at or above the contrast floor against the card

#### Scenario: A blocked or tinted card

- **WHEN** a blocked card or a card with a type tint is drawn in the dark theme
- **THEN** it stays distinguishable inside the same column
- **AND** its words remain readable

#### Scenario: Dark surfaces in code and CSS agree

- **WHEN** the dark card surface is used by script-computed tint colours
- **THEN** its value matches the dark theme's `--color-surface` token
