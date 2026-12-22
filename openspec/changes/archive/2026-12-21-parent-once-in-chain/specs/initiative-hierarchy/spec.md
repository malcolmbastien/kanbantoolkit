## MODIFIED Requirements

### Requirement: Relationships leads with the connected objective

The **Relationships** tab SHALL show a connected objective as one rounded **Roll up into** table:
an indigo target row labelled **Objective** with title, period and portfolio board, then the
**Rolls up to** chain rows in the same table, each naming its issue type and kind. A root
initiative keeps its editable picker, key results and progress; a card or nested initiative shows
an inherited objective as a link. With no objective, the chain alone stands as **Rolls up to**.

#### Scenario: A card with an inherited objective

- **WHEN** a person opens Relationships for a card beneath a mapped initiative
- **THEN** one Roll up into table holds the labelled objective row followed by the chain rows, beginning with the mapped initiative
- **AND** each chain row names its issue type and kind
- **AND** no separate Rolls up to heading is drawn
- **AND** choosing the objective row opens that objective on the portfolio board

#### Scenario: A nested initiative with no mapped ancestor

- **WHEN** a person opens Relationships for a nested initiative whose chain serves no objective
- **THEN** no Roll up into section is drawn
- **AND** the chain stands alone as Rolls up to

## ADDED Requirements

### Requirement: A parented item shows its parent once and edits it from the chain

When an item has a parent, **Relationships** SHALL show that parent only as the last ancestor row
of the chain (in **Roll up into** when an objective is connected, else under **Rolls up to**).
**Change parent** SHALL sit in that chain section's header and open the parent picker inline
beneath the chain; no separate **Parent** heading or parent card SHALL repeat it. An item with no
parent SHALL keep a **Parent** section to add one, or for a mapped root to explain why it stays
top-level and offer **Clear objective**.

#### Scenario: A parented card

- **WHEN** a person opens Relationships for a card or nested initiative with a parent
- **THEN** the parent appears once in the ancestor chain
- **AND** no Parent heading or repeated parent card is drawn
- **AND** Change parent sits beside the chain section heading and opens the picker inline beneath the chain

#### Scenario: An item with no parent

- **WHEN** a person opens Relationships for an item with no parent
- **THEN** the Parent section shows No parent with Change parent, or the mapped-root explanation with Clear objective
