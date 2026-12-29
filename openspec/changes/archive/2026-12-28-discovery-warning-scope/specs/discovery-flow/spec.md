## ADDED Requirements

### Requirement: Discovery warnings follow explicit states and dates

A discovery option SHALL carry only warnings about its explicit state, its links and dates the user
entered: **Blocked**, **Waiting on**, overdue and due-soon due dates, **Due before target**, late
sub-tasks and **Late start** from a passed target start. Delivery-only **Nd in lane** / **Stale**
and **Unowned** badges SHALL NOT appear on discovery cards or in their warnings, and initiative
health and rollup flags SHALL NOT apply to options.

#### Scenario: A dated discovery option

- **WHEN** a discovery option has a passed due date, a late checklist entry and a passed target start
- **THEN** its card and drawer show the overdue, late sub-task and Late start warnings
- **AND** the drawer also shows Due before target when the dates disagree

#### Scenario: An old, unowned discovery option

- **WHEN** a discovery option has sat in Ideas beyond the staleness threshold with no assignee
- **THEN** its card and warnings show no Nd in lane, Stale or Unowned warning
