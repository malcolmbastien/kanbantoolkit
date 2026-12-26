## MODIFIED Requirements

### Requirement: An initiative keeps its people in the foot beneath the progress reading

At **Summary** and **Full** an initiative card SHALL show its assigned people in the footer band beneath the progress bar and percentage, drawn even when people are the only content there; they never repeat on the progress row. A regular Full card SHALL put its people at the right of its footer band with its other foot facts, keeping tags and sub-task progress in the body meta row; people alone still draw the foot.

#### Scenario: An initiative at Full

- **WHEN** an initiative card with people and a progress reading is shown at **Full**
- **THEN** its people sit in the footer band below the progress bar and percentage
- **AND** the progress row does not repeat them

#### Scenario: An initiative at Summary

- **WHEN** the same initiative is shown at **Summary**
- **THEN** its people sit in the footer band below the progress bar and percentage
- **AND** the progress row does not repeat them

#### Scenario: People are the only footer content

- **WHEN** a card has people but no due date, link, Done stamp or other footer content
- **THEN** the footer band is still drawn and holds the people

#### Scenario: A regular Full card

- **WHEN** a regular Full card has assignees
- **THEN** its people sit at the right of the footer band, not in the body meta row
- **AND** its tags and sub-task progress remain in the body meta row

### Requirement: A Full card's tags sit at the left of its meta row

At **Full**, a regular card's tags SHALL sit at the left of its body meta row beside sub-task progress; people sit in the footer, not the meta row, and tags alone still draw the row. A wide initiative's tags SHALL sit at the left of its footer band beneath progress. Tags appear once on the face; Summary shows none.

#### Scenario: A card with tags and other foot facts

- **WHEN** a regular Full card carries tags, sub-task progress and people
- **THEN** its tags sit first on the left of the body meta row with the progress pill
- **AND** the people sit on the right of the footer band
- **AND** the tags appear nowhere else on the card face

#### Scenario: Tags are the only footer content

- **WHEN** a regular Full card carries tags and no progress or people
- **THEN** the body meta row is still drawn and holds the tags at its left
- **AND** no empty footer band is drawn

#### Scenario: A wide initiative with tags

- **WHEN** an initiative card carrying tags is shown at Full
- **THEN** its tags sit at the left of the footer band beneath its progress reading
