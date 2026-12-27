## MODIFIED Requirements

### Requirement: A nested initiative does not also serve an objective

An initiative with a parent SHALL inherit its parent's objective through the decomposition and
SHALL NOT be mapped separately. Its Relationships tab SHALL NOT offer an objective picker or an
empty **Strategic impact** notice. When its chain serves an objective, the **Rolls up to** table
SHALL show that inherited objective as a read-only link; with no mapped ancestor, the objective
row is omitted and any chain stands alone under the same heading.

#### Scenario: A nested initiative in the Strategic impact section

- **WHEN** a person reads the Relationships tab of a nested initiative whose root serves an objective
- **THEN** the Rolls up to table shows that inherited objective as a link to its portfolio board
- **AND** it offers no objective picker and no empty Strategic impact notice

#### Scenario: Nested initiative with no objective

- **WHEN** a person reads the Relationships tab of a nested initiative whose chain serves no objective
- **THEN** no objective row or Strategic impact section is drawn
- **AND** any parent chain stands alone under the Rolls up to heading

### Requirement: Relationships leads with the connected objective

The **Relationships** tab SHALL show a connected objective as one rounded **Rolls up to** table:
an indigo target row labelled **Objective** with title, period and portfolio board, then the
ancestor chain rows in the same table, each naming its issue type and kind. A root initiative
keeps its key results and progress; a card or nested initiative shows an inherited objective as a
link. With no objective, the chain alone stands under the same **Rolls up to** heading.

#### Scenario: A card with an inherited objective

- **WHEN** a person opens Relationships for a card beneath a mapped initiative
- **THEN** one Rolls up to table holds the labelled objective row followed by the chain rows, beginning with the mapped initiative
- **AND** each chain row names its issue type and kind
- **AND** the table draws one Rolls up to heading
- **AND** choosing the objective row opens that objective on the portfolio board

#### Scenario: A nested initiative with no mapped ancestor

- **WHEN** a person opens Relationships for a nested initiative whose chain serves no objective
- **THEN** no objective row or table is drawn
- **AND** the chain stands alone under the Rolls up to heading

#### Scenario: No objective dropdown

- **WHEN** a person opens Relationships for any item
- **THEN** no Choose an objective or Change objective control is drawn there

### Requirement: A parented item shows its parent once and aligns board links

With a parent, **Relationships** SHALL show it only as the last ancestor row of the chain, with
no separate **Parent** section or parent-edit controls there. Every board link in the **Rolls up
to** table — the objective row's and each ancestor row's — SHALL end at the same right edge.
Changing a parent or objective happens in the Overview **Parent** selector.

#### Scenario: A parented card

- **WHEN** a person opens Relationships for a card or nested initiative with a parent
- **THEN** the parent appears once in the ancestor chain
- **AND** no Parent heading or Change parent control is drawn
- **AND** all board links in the table — objective and ancestors — end at the same right edge
