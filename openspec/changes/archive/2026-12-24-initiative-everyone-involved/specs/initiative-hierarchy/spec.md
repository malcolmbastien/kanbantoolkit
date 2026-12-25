## ADDED Requirements

### Requirement: An initiative's Relationships tab lists everyone involved

An initiative's **Relationships** tab SHALL show an **Everyone involved** section directly after
**Breaks down into** as one plain aggregate list, with no map, graph or view toggle. It SHALL list
each person assigned to the initiative or to any work below it once, marked **Direct** or **Via
cards**, with their assigned work beneath their name. A card SHALL NOT show the section.

#### Scenario: Direct and indirect people in one list

- **WHEN** a person opens **Relationships** on an initiative with people assigned to it directly and
  people assigned to cards below it
- **THEN** **Everyone involved** follows **Breaks down into**
- **AND** each person appears once, direct people first, marked **Direct** or **Via cards**
- **AND** the work each person is assigned to appears beneath their name
- **AND** the section draws no map, graph or view toggle

#### Scenario: A person is both direct and on work below

- **WHEN** a person is assigned to the initiative itself and to a card below it
- **THEN** that person appears once, marked **Direct**
- **AND** the card is listed beneath their name

#### Scenario: A card has no such section

- **WHEN** a person opens **Relationships** on a card
- **THEN** no **Everyone involved** section is drawn

### Requirement: Everyone involved gathers unassigned leaf work under Unassigned

Leaf work below an initiative with no assignee SHALL appear under **Unassigned** in **Everyone
involved**. An unassigned nested initiative whose work below has owners SHALL NOT itself be listed
as unassigned. When nobody is assigned directly or below, the section SHALL say nobody is assigned
yet.

#### Scenario: Work below with nobody assigned

- **WHEN** a leaf work item below the initiative has no assignee
- **THEN** it appears under **Unassigned**
- **AND** an unassigned nested initiative that has assigned work below it is not listed as unassigned

#### Scenario: Nobody is involved

- **WHEN** an initiative has no direct assignees and nothing below it has an assignee
- **THEN** the section says nobody is assigned to the initiative or the work below it yet

## MODIFIED Requirements

### Requirement: Progress below shows only the progress detail

In an initiative's **Relationships** tab, **Progress below** SHALL show only the detailed reading
of the progress bar: the percentage, the `done of total` count, the four stage counts and the
bar. It SHALL NOT render a separate item-count line, a Waiting/Working/Finished text line, risk
or warning chips, a filter group or an All children control. **Breaks down into** SHALL always
list every direct child in stage order, followed by **Everyone involved** and then **Planned dates**.

#### Scenario: Reading Progress below

- **WHEN** a person opens Relationships for an initiative whose work carries risks
- **THEN** Progress below shows the percentage, done-of-total, four stage counts and bar
- **AND** no separate items-below line, Waiting/Working/Finished line, risk chips or filter group appear there
- **AND** every direct child is listed under Breaks down into without needing a reset

#### Scenario: The order below Progress below

- **WHEN** a person reads an initiative's Relationships tab
- **THEN** Breaks down into follows Progress below
- **AND** Everyone involved follows the children
- **AND** Planned dates follows Everyone involved
