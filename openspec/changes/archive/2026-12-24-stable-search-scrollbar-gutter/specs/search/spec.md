## ADDED Requirements

### Requirement: Search keeps its layout stable when the scrollbar appears

The board Search view SHALL reserve its vertical scrollbar gutter so the filter card, query field
and results table keep the same horizontal position and width whether or not the vertical
scrollbar is present. Its content SHALL NOT shift sideways when a query or filter changes the list
between a short and a scrolling view.

#### Scenario: A short result list becomes a scrolling one

- **WHEN** a person narrows Search to a short result list with no vertical scrollbar and then
  clears the query so the full live list scrolls
- **THEN** the query field, filter card and results table keep the same horizontal position and
  width

#### Scenario: A scrolling list becomes short again

- **WHEN** the query narrows the scrolling list back to a short list
- **THEN** the Search content keeps the same horizontal alignment without shifting
