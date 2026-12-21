## MODIFIED Requirements

### Requirement: Relationships leads with the connected objective

The **Relationships** tab SHALL show a connected objective in a dedicated **Objective** section,
then **Rolls up to** directly beneath it, then **Parent**. It SHALL draw the objective as an
indigo target card with title, period and portfolio board. A root initiative keeps its editable
picker, key results and progress; a card or nested initiative shows an inherited objective as a
link; with neither, no section is drawn. **Rolls up to** lists only the parent chain and is
omitted with no parent.

#### Scenario: A card with an inherited objective

- **WHEN** a person opens Relationships for a card beneath a mapped initiative
- **THEN** the Objective section sits above Rolls up to, which sits above Parent
- **AND** the Objective card shows the title, period and portfolio board and opens that objective
- **AND** Rolls up to lists only the parent chain, beginning with the mapped initiative

#### Scenario: A nested initiative with no mapped ancestor

- **WHEN** a person opens Relationships for a nested initiative whose chain serves no objective
- **THEN** no Objective section is drawn
- **AND** Rolls up to sits above Parent
