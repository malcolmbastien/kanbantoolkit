## MODIFIED Requirements

### Requirement: Item dates are real calendar days

Target start, target end and due date SHALL be a real `YYYY-MM-DD` calendar day between 1900-01-01
and 2100-12-31, or empty; any other value SHALL be refused before storage in the model, server and
API. A due date need not fall inside the target window — a promise before the plan is a warning,
never a refusal. A legacy stored value outside the rule SHALL stay readable until a date changes.

#### Scenario: A date that is not a real day is refused

- **WHEN** a caller supplies an impossible calendar day such as `2026-02-30`, an out-of-range year
  such as `9999-12-31`, or a non-date value in the drawer, bulk bar, card menu, API or workspace write
- **THEN** no date is stored and the previous value stays
- **AND** the API and workspace write answer `422`

#### Scenario: A promise before the plan is a warning, not a refusal

- **WHEN** a person sets a due date before the card's target window
- **THEN** the due date is stored
- **AND** the card shows **Due before target** rather than refusing the date

#### Scenario: A legacy stored non-day stays readable

- **WHEN** an item stored by an older version carries a target value outside the rule and a write
  changes neither target date
- **THEN** the item remains readable and the unrelated write is allowed
