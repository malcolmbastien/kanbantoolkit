## MODIFIED Requirements

### Requirement: A selected person's Work map inspector shows their work across initiatives

A selected person's Work map inspector SHALL group each connected initiative and list every live work item on this board beneath it assigned to that person, in decomposition order with its derived stage. A direct assignment SHALL be shown as a **Direct** badge in the initiative's header row, not as a work row. Archived and other-board work SHALL NOT be listed. Choosing an initiative row SHALL select it as before, and no Works with or roster section SHALL appear.

#### Scenario: Reading a person's work across initiatives

- **WHEN** a person selects Maya on the Work map
- **THEN** the inspector groups **Signup redesign** with a **Direct** badge in its header and the live cards **Rebuild the signup form** and **Signup validation on retry** beneath it
- **AND** it groups **Billing migration** with **Payment retries on soft decline** and no **Direct** badge
- **AND** choosing an initiative row selects that initiative on the map as before

#### Scenario: Direct-only and archived work

- **WHEN** a person is directly assigned to an initiative whose only assigned card below is archived
- **THEN** the initiative header shows a **Direct** badge with no work rows and no archived card row

#### Scenario: No connected initiative

- **WHEN** a selected person has no live initiative connection
- **THEN** the inspector says no live initiative is connected to this person
