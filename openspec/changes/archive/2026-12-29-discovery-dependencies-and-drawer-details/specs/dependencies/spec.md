## ADDED Requirements

### Requirement: Discovery options carry no dependencies

A discovery option SHALL NOT carry a dependency in either direction. `canDepend`, the store, the
API and MCP SHALL refuse a link whose dependent or dependency is placed in a discovery flow. The
dependency picker SHALL offer only delivery items and SHALL NOT offer a discovery option. Migration
and workspace import SHALL remove stored links touching a discovery option.

#### Scenario: Waiting on a discovery option

- **WHEN** a delivery card tries to depend on an item placed in a discovery flow
- **THEN** the link is refused and nothing is written

#### Scenario: A discovery option waits on delivery

- **WHEN** a discovery option tries to depend on a delivery card or initiative
- **THEN** the link is refused and nothing is written

#### Scenario: Organized without dependencies

- **WHEN** a person opens a discovery option's Overview and Relationships
- **THEN** the Dependencies section and Add a dependency control are not offered
- **AND** its type and tags remain editable as usual

#### Scenario: Old state loses discovery links

- **WHEN** an older workspace or import carries a link touching a discovery option
- **THEN** the link is removed while every link between delivery items remains
