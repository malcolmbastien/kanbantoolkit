## MODIFIED Requirements

### Requirement: Relationships leads with the connected objective

The **Relationships** tab SHALL show a connected objective as one rounded **Objective** table:
an indigo target row with title, period and portfolio board, then the **Rolls up to** chain rows
in the same table, then **Parent**. A root initiative keeps its editable picker, key results and
progress; a card or nested initiative shows an inherited objective as a link. With no objective,
the chain alone stands as **Rolls up to**.

#### Scenario: A card with an inherited objective

- **WHEN** a person opens Relationships for a card beneath a mapped initiative
- **THEN** one Objective table holds the target objective row followed by the chain rows, beginning with the mapped initiative
- **AND** no separate Rolls up to heading is drawn
- **AND** choosing the objective row opens that objective on the portfolio board

#### Scenario: A nested initiative with no mapped ancestor

- **WHEN** a person opens Relationships for a nested initiative whose chain serves no objective
- **THEN** no Objective section is drawn
- **AND** the chain stands alone as Rolls up to above Parent
