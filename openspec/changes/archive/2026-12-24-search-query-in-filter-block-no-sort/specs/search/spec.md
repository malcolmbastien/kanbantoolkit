## ADDED Requirements

### Requirement: Search keeps its query in the filter block and clears everything

On a wide window Search SHALL put its query field inside the same labelled filter block as the
property controls, with the result summary and keyboard hint beneath it. The query SHALL count as
an active filter, and **Clear filters** SHALL sit at the top of that block above the search field
and clear the query, property filters and stage while leaving saved filters stored. The Search
view SHALL NOT offer a sort preference; results SHALL stay ordered by relevance.

#### Scenario: Reading the integrated query field

- **WHEN** a person opens the Search view on a wide window
- **THEN** the query field, result summary and keyboard hint sit inside the filter block
- **AND** **Clear filters** sits at the top above the query field when anything is active
- **AND** no sort preference control is shown

#### Scenario: Searching marks filters active

- **WHEN** a person types a search term
- **THEN** the header reads **Filters active** and **Clear filters** is offered
- **AND** the summary names the result count without saying how results are sorted

#### Scenario: Clearing everything

- **WHEN** a person clicks **Clear filters** with a query, a filter and a stage active
- **THEN** the query field empties, the filters and stage clear, **No filters** returns
- **AND** saved filters remain stored for later use

#### Scenario: On a phone

- **WHEN** a person opens Search on a phone
- **THEN** the query field stays visible while the filter controls fold behind the **Filters**
  toggle
