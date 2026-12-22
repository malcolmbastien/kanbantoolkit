## MODIFIED Requirements

### Requirement: A parented item shows its parent once and edits it from the chain

With a parent, **Relationships** SHALL show it only as the last ancestor row of the chain (in
**Roll up into** with an objective, else **Rolls up to**). **Change parent** SHALL sit on that
immediate parent row and open the picker inline beneath the chain; no separate **Parent** heading
or card repeats it. Without a parent, a **Parent** section adds one, or explains why a mapped root
stays top-level.

#### Scenario: A parented card

- **WHEN** a person opens Relationships for a card or nested initiative with a parent
- **THEN** the parent appears once in the ancestor chain
- **AND** no Parent heading or repeated parent card is drawn
- **AND** Change parent sits on that immediate parent row and opens the picker inline beneath the chain

#### Scenario: An item with no parent

- **WHEN** a person opens Relationships for an item with no parent
- **THEN** the Parent section shows No parent with Change parent, or the mapped-root explanation with Clear objective
