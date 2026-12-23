## MODIFIED Requirements

### Requirement: Nested exit criteria name the applying column

Each criterion SHALL carry the lane that lists it. When any effective criterion is inherited from
another lane, the Full card checklist and the side drawer’s Exit criteria rows SHALL name the
applying column on each row (`via Dev`) with the title `Applied by Dev`. When every criterion
belongs to the card’s own cell, no source label SHALL be drawn. The labels SHALL follow a lane
rename and SHALL NOT change counts, ticks, order, status, moves or warnings.

#### Scenario: Criteria inherited from a parent column

- **WHEN** Dev lists an unticked criterion and a card sits in Dev’s Column 1
- **THEN** the Full card checklist row shows `via Dev` and title `Applied by Dev`
- **AND** the drawer’s Exit criteria row shows the same source label

#### Scenario: Parent and own criteria together

- **WHEN** Column 1 adds its own criterion beneath Dev’s criterion
- **THEN** each row names its own applying column
- **AND** the parent’s criteria stay before Column 1’s own

#### Scenario: A single cell’s own criteria

- **WHEN** a card sits in a cell whose only criteria are its own
- **THEN** the Full checklist and drawer draw no repeated column name

#### Scenario: Summary, Compact and Mini keep counts

- **WHEN** the board is read at Summary, Compact or Mini
- **THEN** Summary shows the chip with ticked/total counts and no source label
- **AND** Compact and Mini draw no exit-criteria marker but keep the counts in their accessible name and hover reading
