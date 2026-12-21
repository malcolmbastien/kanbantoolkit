## ADDED Requirements

### Requirement: A Full card's tags sit at the left of its footer band

At **Full** detail, a card's tags SHALL sit at the left of its footer band, ahead of the other
foot facts, on regular cards and initiative cards alike. A footer band whose only content is tags
SHALL still be drawn. Tags SHALL appear once on the face, and **Summary** SHALL continue to show
no tags.

#### Scenario: A card with tags and other foot facts

- **WHEN** a Full card carries tags and a due date, sub-tasks or people
- **THEN** its tags sit first on the left of the footer band
- **AND** they appear nowhere else on the card face

#### Scenario: Tags are the only footer content

- **WHEN** a Full card carries tags and no due date, link, Done stamp, sub-tasks or people
- **THEN** the footer band is still drawn and holds the tags at its left

#### Scenario: A wide initiative with tags

- **WHEN** an initiative card carrying tags is shown at Full
- **THEN** its tags sit at the left of the footer band beneath its progress reading
