## REMOVED Requirements

### Requirement: The drawer Overview leads with the parent card

**Reason**: The compact parent card is replaced by a normal Parent field in the Overview properties grid, with the selector itself naming the parent and its metadata.

**Migration**: See **Overview puts the Parent selector below Priority** and **The Parent selector unifies initiatives and objectives**.

### Requirement: A parented item shows its parent once and edits it from the chain

**Reason**: Relationships is now read-only for hierarchy; the Parent selector in Overview owns changing parent or objective, and board links align on every ancestor row.

**Migration**: See **A parented item shows its parent once and aligns board links** and **The Parent selector unifies initiatives and objectives**.

## MODIFIED Requirements

### Requirement: A mapped initiative stays a root

An initiative mapped to an objective SHALL NOT be given a parent initiative.

#### Scenario: The drawer refuses a mapped initiative

- **WHEN** a person opens Overview for an initiative that serves an objective
- **THEN** the Parent field names that objective with its period and board
- **AND** initiatives in the selector are disabled with a reason to choose No parent first

#### Scenario: The card menu does not start a dead pick

- **WHEN** a person opens the card menu for a mapped initiative
- **THEN** it names the objective that keeps the initiative at the top
- **AND** it does not offer `Set parent…`

#### Scenario: The store refuses the write

- **WHEN** a mapped initiative is asked to roll up under another initiative by any path
- **THEN** the parent is not changed
- **AND** the refusal names the objective and the way to resolve it

### Requirement: Clearing the objective enables a parent

An initiative that no longer serves an objective SHALL be eligible for a parent, subject to the other hierarchy rules.

#### Scenario: Clearing the objective

- **WHEN** a person chooses No parent in a mapped initiative's Overview Parent selector
- **THEN** its objective clears and the Parent field reads Choose a parent
- **AND** initiatives in the selector become selectable

### Requirement: Relationships leads with the connected objective

The **Relationships** tab SHALL show a connected objective as one rounded **Roll up into** table:
an indigo target row labelled **Objective** with title, period and portfolio board, then the
**Rolls up to** chain rows in the same table, each naming its issue type and kind. A root
initiative keeps its key results and progress; a card or nested initiative shows an inherited
objective as a link. With no objective, the chain alone stands as **Rolls up to**.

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

#### Scenario: No objective dropdown

- **WHEN** a person opens Relationships for any item
- **THEN** no Choose an objective or Change objective control is drawn there

## ADDED Requirements

### Requirement: Overview puts the Parent selector below Priority

The card drawer's **Overview** SHALL place a **Parent** field directly below the Priority/Type
row in the properties grid. It SHALL render a dropdown selector naming the current parent
initiative or objective with its metadata, or **Choose a parent** when none is set.

#### Scenario: A card or initiative with a parent

- **WHEN** a person opens Overview for an item with a parent
- **THEN** the Parent field sits below Priority
- **AND** its selector names the parent initiative with its kind and board

#### Scenario: A mapped initiative

- **WHEN** a person opens Overview for an initiative that serves an objective
- **THEN** the Parent selector names that objective with its period and board

### Requirement: The Parent selector unifies initiatives and objectives

The Overview Parent selector SHALL be a searchable dropdown grouped into **Objectives** and
**Initiatives**. Every objective SHALL name its period and portfolio board; every initiative
SHALL name its kind and board. **No parent** SHALL appear to clear the relationship. Choices the
hierarchy refuses SHALL remain listed, disabled, with the reason stated; selecting an objective
sets it as a root initiative's objective, and selecting an initiative sets the parent.

#### Scenario: Reading the choices

- **WHEN** a person opens the Parent selector
- **THEN** Objectives and Initiatives each have a group
- **AND** each option states what it is and where it lives
- **AND** No parent is offered

#### Scenario: An invalid choice

- **WHEN** the item is a card or a mapped root initiative
- **THEN** objectives for a card or initiatives for a mapped root are disabled with the reason stated

#### Scenario: Selecting either kind

- **WHEN** a root initiative chooses an objective and later an initiative (after No parent)
- **THEN** the objective sets Roll up into and the initiative sets the decomposition parent

### Requirement: A parented item shows its parent once and aligns board links

With a parent, **Relationships** SHALL show it only as the last ancestor row of the chain, with
no separate **Parent** section or parent-edit controls there. Every ancestor row's board link
SHALL align at the same right edge. Changing a parent or objective happens in the Overview
**Parent** selector.

#### Scenario: A parented card

- **WHEN** a person opens Relationships for a card or nested initiative with a parent
- **THEN** the parent appears once in the ancestor chain
- **AND** no Parent heading or Change parent control is drawn
- **AND** all ancestor board links end at the same right edge
