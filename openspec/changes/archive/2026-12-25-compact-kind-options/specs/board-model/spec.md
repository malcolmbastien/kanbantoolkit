## ADDED Requirements

### Requirement: Column properties pairs WIP limit with Kind

The lane settings popover SHALL place **WIP limit** and **Kind** on one row whenever both are offered, with WIP limit first and Kind beside it. Its kind options SHALL be labelled **Active** and **Queue** only, with no explanatory description text. The values, save behavior and remaining fields SHALL remain unchanged.

#### Scenario: Opening Column properties on a cards cell

- **WHEN** a person opens Column properties on a cards cell that offers both fields
- **THEN** WIP limit and Kind sit on the same row, WIP limit first
- **AND** the Kind options read only Active and Queue
- **AND** the other fields keep their order and behavior
