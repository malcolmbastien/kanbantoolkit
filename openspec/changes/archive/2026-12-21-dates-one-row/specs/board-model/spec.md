## RENAMED Requirements

- FROM: `### Requirement: The Due field sits beneath the target end date`
- TO: `### Requirement: The dates share one row`

## MODIFIED Requirements

### Requirement: The dates share one row

In the card drawer's **Overview**, **Target start**, **Target end** and **Due** SHALL be three
separate fields, each visibly labelled by name, in one row in that order. No combined **Target
dates** label SHALL stand in their place. Due SHALL carry its due-soon or overdue chip beneath it
in its own column. On a phone the three fields SHALL stack full width so date values are not
clipped.

#### Scenario: An item with a target window and an overdue due date

- **WHEN** a person opens an item that has target start, target end and an overdue due date
- **THEN** Target start, Target end and Due sit side by side in one row, in that order
- **AND** the overdue chip sits beneath Due in its column

#### Scenario: An item without a due date

- **WHEN** a person opens an item that has target dates and no due date
- **THEN** Target start and Target end remain in the row
- **AND** the empty Due field stays beside Target end

#### Scenario: A phone

- **WHEN** a person opens the Overview drawer on a phone
- **THEN** Target start, Target end and Due stack full width in that order
