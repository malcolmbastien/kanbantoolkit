## ADDED Requirements

### Requirement: Board scrollbars do not change column layout

The board and management-board vertical scrollers SHALL reserve their scrollbar gutter so showing
or hiding a vertical scrollbar never changes the content width or column widths.

#### Scenario: Scrollbar appears or disappears

- **WHEN** board content changes between overflowing the viewport vertically and fitting it
- **THEN** the vertical scrollbar gutter stays reserved
- **AND** the cards and initiatives columns keep the same widths
