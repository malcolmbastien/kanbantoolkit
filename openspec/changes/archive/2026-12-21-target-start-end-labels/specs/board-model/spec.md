## MODIFIED Requirements

### Requirement: The Due field sits beneath the target end date

In the card drawer's **Overview**, **Target start** and **Target end** SHALL be separate fields,
each visibly labelled by name, side by side on one row with start on the left and end on the
right. No combined **Target dates** label SHALL stand in their place. The **Due** field SHALL sit
in the right column beneath **Target end** rather than under **Target start**, filling that
column, and its due-soon or overdue chip SHALL sit with it in that same column.

#### Scenario: An item with a target window and an overdue due date

- **WHEN** a person opens an item that has target start, target end and an overdue due date
- **THEN** Target start and Target end are named above their own fields on one row
- **AND** the Due field is in the right column below that row
- **AND** it aligns beneath Target end rather than Target start
- **AND** the overdue chip stays with it in the right column

#### Scenario: An item without a due date

- **WHEN** a person opens an item that has target dates and no due date
- **THEN** the empty Due field still sits in the right column beneath Target end
