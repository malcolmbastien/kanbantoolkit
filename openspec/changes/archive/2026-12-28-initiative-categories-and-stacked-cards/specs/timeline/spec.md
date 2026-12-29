## MODIFIED Requirements

### Requirement: Timeline search and facets narrow the plan

The timeline SHALL offer search and filters for board, owner, stage, priority, card type, initiative category, tag, warnings-only and hide-done, with active result count and Clear filters. Card type narrows cards, initiative category narrows swimlanes, tags match carried tags, and mismatches leave no work.

#### Scenario: Filtering by card type and initiative category

- **WHEN** a person chooses a card type or an initiative category in the filter panel
- **THEN** cards of another type drop while initiative headings remain context, and swimlanes of another category disappear
- **AND** the choice is carried by `tltype` or `tlcategory`
