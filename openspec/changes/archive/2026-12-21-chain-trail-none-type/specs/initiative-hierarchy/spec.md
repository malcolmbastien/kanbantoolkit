## ADDED Requirements

### Requirement: The roll-up chain reads upward and leaves None type blank

In the **Rolls up to** / **Roll up into** chain, each row SHALL show a subtle, aria-hidden upward
chevron and connecting rail marking the parent-child climb toward the root. When the current
item's type is the built-in None, its chain row SHALL omit the type line rather than printing
**None**. The decoration SHALL NOT change clickable ancestor rows, board chips or chain text.

#### Scenario: A chain of ancestors and the current item

- **WHEN** a person opens Relationships for an item with a parent
- **THEN** every chain row shows an upward chevron with a rail between consecutive rows
- **AND** the current item's row shows its title

#### Scenario: The current item has type None

- **WHEN** the current card's type is None and Relationships is shown
- **THEN** its chain row leaves the type line blank
- **AND** no None label is printed in that row
