## ADDED Requirements

### Requirement: Saved filters sit above the Search query field

The board Search view SHALL place the **Saved filters** control's row above the query field in
the filter card, below the **Filters** header on a wide window. The query field, summary and
keyboard hint SHALL follow beneath it, with the property fields below them. On a phone the saved
filters row and query field SHALL remain visible while the remaining filter controls fold behind
the **Filters** toggle.

#### Scenario: Reading the filter card order

- **WHEN** a person opens the Search view on a wide window
- **THEN** the **Filters** header, the **Saved filters** row, the query field and the property fields appear in that order

#### Scenario: On a phone

- **WHEN** a person opens Search on a phone with the filter controls folded
- **THEN** the **Saved filters** row and query field remain visible above the **Filters** toggle
