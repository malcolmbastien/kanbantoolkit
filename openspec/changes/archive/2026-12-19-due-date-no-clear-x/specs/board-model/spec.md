## ADDED Requirements

### Requirement: The Due field has no separate clear button

An item's **Due** field in the card drawer SHALL show the date input and its overdue reading
without a separate X clear button beside the input. Clearing the date SHALL use the date picker's
**Clear date** control.

#### Scenario: Opening a card with a due date

- **WHEN** a person opens a card that carries a due date
- **THEN** the **Due** field shows the date and, when applicable, the overdue chip
- **AND** it offers no separate X clear button
