## ADDED Requirements

### Requirement: Relationship rows name their kinds and risk chips carry no heading

In **Relationships**, the objective row SHALL label itself **Objective · period**, and every
**Rolls up to** chain row SHALL name its issue type and kind beneath its title, matching the
direct parent row. The risk chips under **Progress below** SHALL appear without a visible
**Needs attention** heading while keeping their accessible group name.

#### Scenario: Reading the objective and chain rows

- **WHEN** a person opens Relationships for an item whose chain serves an objective
- **THEN** the objective row reads **Objective · period**
- **AND** each chain row names its issue type and kind beneath the title

#### Scenario: Reading the risk chips

- **WHEN** the initiative below has work carrying risks
- **THEN** the risk chips are shown under Progress below without a Needs attention heading

## MODIFIED Requirements

### Requirement: Relationships leads with the connected objective

The **Relationships** tab SHALL show a connected objective as one rounded **Objective** table:
an indigo target row labelled **Objective** with title, period and portfolio board, then the
**Rolls up to** chain rows in the same table, each naming its issue type and kind, then
**Parent**. A root initiative keeps its editable picker, key results and progress; a card or
nested initiative shows an inherited objective as a link. With no objective, the chain alone
stands as **Rolls up to**.

#### Scenario: A card with an inherited objective

- **WHEN** a person opens Relationships for a card beneath a mapped initiative
- **THEN** one Objective table holds the labelled objective row followed by the chain rows, beginning with the mapped initiative
- **AND** each chain row names its issue type and kind
- **AND** no separate Rolls up to heading is drawn
- **AND** choosing the objective row opens that objective on the portfolio board

#### Scenario: A nested initiative with no mapped ancestor

- **WHEN** a person opens Relationships for a nested initiative whose chain serves no objective
- **THEN** no Objective section is drawn
- **AND** the chain stands alone as Rolls up to above Parent
