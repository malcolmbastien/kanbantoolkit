## MODIFIED Requirements

### Requirement: Summary initiative cards omit the item-count line

At **Summary** detail an initiative card SHALL show its progress bar and percentage and SHALL NOT
show a text line counting the items below it. The title SHALL share its row with the top-right
marks, and the percentage SHALL sit beside the progress bar, so the face has no empty header row
and no separate percentage row. The progress bar SHALL keep its accessible counts, and the
drawer's hierarchy reading SHALL keep percentage, done-of-total and stage counts without an
item-count line.

#### Scenario: An initiative card at Summary

- **WHEN** a person switches the board to Summary
- **THEN** the initiative shows its progress bar and percentage without an “N items below” line
- **AND** its title shares a row with the top-right marks and the percentage sits beside the bar
- **AND** the card stays compact rather than leaving blank rows above and beside the reading

#### Scenario: The drawer's hierarchy reading

- **WHEN** the person opens that initiative's Relationships tab
- **THEN** the hierarchy reading still shows the percentage, done-of-total and stage counts
- **AND** it draws no separate “N items below it” line
