## ADDED Requirements

### Requirement: Description references are searched by their labels

Explanations of a search hit in a card description SHALL read inline card and teammate references
by the `#Title` and `@Name` labels the description shows, resolving current titles where the
workspace knows them, and SHALL NOT show the stored reference markup or target ids.

#### Scenario: Searching a card description with a reference

- **WHEN** a query matches words around a card reference in a description
- **THEN** the result excerpt shows the reference as `#Title` or `@Name`
- **AND** no target id appears in the excerpt
