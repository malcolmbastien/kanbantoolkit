## ADDED Requirements

### Requirement: Timeline ignores out-of-range stored dates

The Timeline SHALL treat a stored out-of-range or malformed date as undated instead of building
its axis or windows from it. An item whose dates are all invalid SHALL appear in **Items with no
dates** with empty date fields so it can be corrected, and the page SHALL remain responsive.

#### Scenario: Entering an out-of-range date in the timeline

- **WHEN** a person types `9999-12-31` into a timeline date field
- **THEN** the row shows the range reason
- **AND** the stored date is unchanged and the timeline does not freeze
- **AND** reloading returns the timeline at its previous date

#### Scenario: A stored out-of-range date from an older build

- **WHEN** a stored item carries `9999-12-31` in its target dates and the timeline opens
- **THEN** the axis uses the valid dates only
- **AND** if it has no other dates the item appears under **Items with no dates** with empty fields
