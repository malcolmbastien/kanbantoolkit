## ADDED Requirements

### Requirement: Search filter choices carry their vocabulary styling

The board Search view's Type, Priority, Tag and Initiative filters SHALL render each choice with
the same mark used elsewhere: card types with their colour/icon (None bare), initiatives with
their kind mark or Initiative type mark, priorities with their chevron and tone, and tags with
their colour/icon. The selected trigger SHALL show the chosen mark and label. The seven filter
fields SHALL stay aligned and the controls SHALL remain operable by keyboard and touch.

#### Scenario: Opening a styled Search filter

- **WHEN** a person opens Type, Priority, Tag or Initiative in the Search filter block
- **THEN** the options show the vocabulary marks and the selected option is marked

#### Scenario: Choosing a styled option

- **WHEN** a person chooses an option
- **THEN** the filter applies and the trigger shows that option's mark and label
