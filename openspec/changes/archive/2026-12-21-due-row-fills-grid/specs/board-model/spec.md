## RENAMED Requirements

- FROM: `### Requirement: The dates share one row`
- TO: `### Requirement: The Due row fills both columns beneath the target window`

## MODIFIED Requirements

### Requirement: The Due row fills both columns beneath the target window

In the card drawer's **Overview**, **Target start** and **Target end** SHALL be separate labelled
fields side by side on one two-column row. No combined **Target dates** label SHALL stand in their
place. The next row SHALL span both columns: **Due**'s label and explanation SHALL fill the left
column while its date field and due-soon or overdue chip sit in the right column directly beneath
**Target end**. On a phone the Due row SHALL stack its left and right parts full width.

#### Scenario: An item with a target window and an overdue due date

- **WHEN** a person opens an item that has target start, target end and an overdue due date
- **THEN** Target start and Target end sit side by side on the first row
- **AND** on the next row the Due label and explanation fill the left column
- **AND** the due date sits in the right column beneath Target end
- **AND** the overdue chip sits beneath the date in that right column

#### Scenario: An item without a due date

- **WHEN** a person opens an item that has target dates and no due date
- **THEN** the empty Due date still sits in the right column beneath Target end
- **AND** the left column still carries the Due label and explanation

#### Scenario: A phone

- **WHEN** a person opens the Overview drawer on a phone
- **THEN** the Due row stacks the label and explanation above the full-width date field
