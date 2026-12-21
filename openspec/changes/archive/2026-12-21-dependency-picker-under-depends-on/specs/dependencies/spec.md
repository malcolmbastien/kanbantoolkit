## ADDED Requirements

### Requirement: Add a dependency sits directly under Depends on

In the side drawer's **Relationships** tab, the **Dependencies** section SHALL place **Add a
dependency** directly beneath **Depends on** and its rows, before **Waiting on this** and its
rows. The waiters group SHALL stay read-only and the note that a link does not block the item
SHALL remain below.

#### Scenario: Opening the Dependencies section

- **WHEN** a person opens Relationships for a card or initiative
- **THEN** Add a dependency appears after Depends on and before Waiting on this
- **AND** Waiting on this still lists only work waiting for this item
