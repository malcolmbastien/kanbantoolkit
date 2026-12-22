## MODIFIED Requirements

### Requirement: The Parent selector unifies initiatives and objectives

The Overview Parent selector SHALL be a searchable dropdown. For an initiative it SHALL group
**Objectives** and **Initiatives**; for a card it SHALL list **Initiatives** only, with no
Objectives group, because a card cannot serve an objective. Every objective SHALL name its
period and portfolio board; every initiative SHALL name its kind and board. **No parent** SHALL
appear to clear the relationship. Choices the hierarchy refuses SHALL remain listed, disabled,
with the reason stated; selecting an objective sets it as a root initiative's objective, and
selecting an initiative sets the parent.

#### Scenario: Reading the choices

- **WHEN** a person opens the Parent selector for an initiative
- **THEN** Objectives and Initiatives each have a group
- **AND** each option states what it is and where it lives
- **AND** No parent is offered

#### Scenario: A card's choices

- **WHEN** a person opens the Parent selector for a card
- **THEN** no Objectives group or objective option is shown
- **AND** the Initiatives group and No parent remain

#### Scenario: An invalid choice

- **WHEN** the item is a mapped root initiative
- **THEN** initiatives are disabled with the reason to choose No parent first

#### Scenario: Selecting either kind

- **WHEN** a root initiative chooses an objective and later an initiative (after No parent)
- **THEN** the objective sets Roll up into and the initiative sets the decomposition parent
