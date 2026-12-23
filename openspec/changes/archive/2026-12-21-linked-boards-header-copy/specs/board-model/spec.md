## ADDED Requirements

### Requirement: The Linked boards header states only its roll-up count

On a program board, the **Linked boards** header SHALL state only how many boards roll up there.
It SHALL NOT repeat that each band is in its own initiatives flow; each linked band keeps its
own **Initiatives flow** badge and **Open board** action.

#### Scenario: Reading Linked boards

- **WHEN** a person opens a program board with linked boards
- **THEN** the Linked boards header counts the boards rolling up there
- **AND** it does not say "each in its own initiatives flow"
