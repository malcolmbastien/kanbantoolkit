## MODIFIED Requirements

### Requirement: An initiative's Relationships tab lists everyone involved

An initiative's **Relationships** tab SHALL show an **Everyone involved** section directly after
**Breaks down into** as one plain aggregate list, with no map, graph or view toggle. It SHALL list
each person assigned to the initiative or to any work below it once, with their assigned work
beneath their name. The list SHALL NOT label people as Direct or Via cards. A card SHALL NOT show
the section.

#### Scenario: Direct and indirect people in one list

- **WHEN** a person opens **Relationships** on an initiative with people assigned to it directly and
  people assigned to cards below it
- **THEN** **Everyone involved** follows **Breaks down into**
- **AND** each person appears once with their assigned work beneath their name
- **AND** no Direct or Via cards qualifier is shown
- **AND** the section draws no map, graph or view toggle

#### Scenario: A person is both direct and on work below

- **WHEN** a person is assigned to the initiative itself and to a card below it
- **THEN** that person appears once with the card beneath their name
- **AND** no Direct or Via cards qualifier is shown

#### Scenario: A card has no such section

- **WHEN** a person opens **Relationships** on a card
- **THEN** no **Everyone involved** section is drawn
