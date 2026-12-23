## MODIFIED Requirements

### Requirement: The dark theme keeps the app readable and its signals recognisable

Text in the dark theme SHALL meet the same contrast floor as in the light theme: 4.5:1 against the
ground it is drawn on, for text that is not deliberately receded as disabled or dimmed. A colour
that carries meaning — a stage, a card type, a tag, a blocked card, a column over its WIP limit, an
overdue date — SHALL keep the hue it has in the light theme. White words on a solid fill SHALL stay
white on that fill.

#### Scenario: A card's title

- **WHEN** a board is drawn dark
- **THEN** a card's title meets the contrast floor against the card

#### Scenario: A column over its limit

- **WHEN** a column is over its WIP limit in the dark theme
- **THEN** its header is the same red hazard band as in the light theme, with white words

#### Scenario: A type and a tag

- **WHEN** a card of a blue type with a red tag is drawn dark
- **THEN** its type cap and header strip are blue and its tag is red, and both meet the contrast floor
