## ADDED Requirements

### Requirement: A selected person's Work map inspector shows their work across initiatives

A selected person's Work map inspector SHALL group each connected initiative and, beneath it, show the person's direct assignment when present and every live work item on this board beneath that initiative assigned to them, in decomposition order with its derived stage. Archived and other-board work SHALL NOT be listed. Choosing an initiative row SHALL select it as before, and no Works with or roster section SHALL appear.

#### Scenario: Reading a person's work across initiatives

- **WHEN** a person selects Maya on the Work map
- **THEN** the inspector groups **Signup redesign** with her direct assignment and the live cards **Rebuild the signup form** and **Signup validation on retry**
- **AND** it groups **Billing migration** with **Payment retries on soft decline** and no direct-assignment row
- **AND** choosing an initiative row selects that initiative on the map as before

#### Scenario: Direct-only and archived work

- **WHEN** a person is directly assigned to an initiative whose only assigned card below is archived
- **THEN** the inspector shows the direct assignment for that initiative and no archived card row

#### Scenario: No connected initiative

- **WHEN** a selected person has no live initiative connection
- **THEN** the inspector says no live initiative is connected to this person
