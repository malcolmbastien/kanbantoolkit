## ADDED Requirements

### Requirement: An initiative's connections badge leaves the drawer closed

An initiative card's hierarchy and connections badge SHALL scope the Connections lens to that
initiative without opening the side drawer. Pressing the same badge again SHALL clear that scope
and still leave the drawer closed. A regular card's waiting-on dependency badge SHALL keep opening
the drawer on **Relationships** with the same scoped lens.

#### Scenario: Pressing an initiative's hierarchy badge

- **WHEN** a person presses the hierarchy and connections badge on an initiative card
- **THEN** the Connections lens shows only that initiative's hierarchy and dependency strings
- **AND** the badge is pressed and the side drawer stays closed

#### Scenario: Pressing it again

- **WHEN** the person presses that initiative's badge again
- **THEN** the scoped strings disappear and the badge is no longer pressed
- **AND** the side drawer stays closed

#### Scenario: A card that waits on work

- **WHEN** a person presses the waiting-on badge on a non-initiative card
- **THEN** the card drawer opens on Relationships with its scoped connections

### Requirement: Summary initiative cards omit the item-count line

At **Summary** detail an initiative card SHALL show its progress bar and percentage and SHALL NOT
show a text line counting the items below it. The progress bar SHALL keep its accessible counts, and
the drawer's hierarchy reading SHALL keep its item count.

#### Scenario: An initiative card at Summary

- **WHEN** a person switches the board to Summary
- **THEN** the initiative shows its progress bar and percentage without an “N items below” line
- **AND** the progress bar's accessible label still names how many items are done of the total

#### Scenario: The drawer's hierarchy reading

- **WHEN** the person opens that initiative's Relationships tab
- **THEN** the hierarchy reading still states the count of items below it
