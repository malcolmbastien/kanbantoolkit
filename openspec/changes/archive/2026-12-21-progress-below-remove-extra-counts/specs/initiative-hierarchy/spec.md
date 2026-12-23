## MODIFIED Requirements

### Requirement: Progress below shows only the progress detail

In an initiative's **Relationships** tab, **Progress below** SHALL show only the detailed reading
of the progress bar: the percentage, the `done of total` count, the four stage counts and the
bar. It SHALL NOT render a separate item-count line, a Waiting/Working/Finished text line, risk
or warning chips, a filter group or an All children control. **Breaks down into** SHALL always
list every direct child in stage order, and **Planned dates** SHALL follow it.

#### Scenario: Reading Progress below

- **WHEN** a person opens Relationships for an initiative whose work carries risks
- **THEN** Progress below shows the percentage, done-of-total, four stage counts and bar
- **AND** no separate items-below line, Waiting/Working/Finished line, risk chips or filter group appear there
- **AND** every direct child is listed under Breaks down into without needing a reset

#### Scenario: The order below Progress below

- **WHEN** a person reads an initiative's Relationships tab
- **THEN** Breaks down into follows Progress below
- **AND** Planned dates follows the children
