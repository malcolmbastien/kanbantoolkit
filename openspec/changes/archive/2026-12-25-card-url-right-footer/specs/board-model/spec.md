## ADDED Requirements

### Requirement: A saved external link sits at the right of the card footer

On regular **Full** cards and wide initiative cards, a saved external link SHALL sit at the right side of the footer band beside the people avatars, while due date, lane age, **Done** and warnings stay on the left. A card without a valid address SHALL draw no link chip.

#### Scenario: A regular Full card with a link

- **WHEN** a regular Full card has a saved external link and people
- **THEN** the link chip sits on the right of the footer band, beside the people
- **AND** the due date, lane age and Done stamp remain on the left

#### Scenario: A wide initiative with a link

- **WHEN** a wide initiative card at Full has a saved external link
- **THEN** its link chip sits at the right of the footer band beside its people

#### Scenario: No saved link

- **WHEN** a card has no usable external address
- **THEN** no link chip is drawn
