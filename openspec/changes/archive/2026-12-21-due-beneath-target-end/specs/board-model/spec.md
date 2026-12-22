## ADDED Requirements

### Requirement: The Due field sits beneath the target end date

In the card drawer's **Overview**, the **Target dates** field SHALL keep target start and target
end on one row, start on the left and end on the right. The **Due** field SHALL sit in the right
column beneath the target end date rather than under the target start date, filling that column,
and its due-soon or overdue chip SHALL sit with it in that same column.

#### Scenario: An item with a target window and an overdue due date

- **WHEN** a person opens an item that has target start, target end and an overdue due date
- **THEN** the Due field is in the right column below the target dates row
- **AND** it aligns beneath the target end rather than the target start
- **AND** the overdue chip stays with it in the right column

#### Scenario: An item without a due date

- **WHEN** a person opens an item that has target dates and no due date
- **THEN** the empty Due field still sits in the right column beneath the target end date
