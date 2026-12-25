## MODIFIED Requirements

### Requirement: Progress below shows only the progress detail

In an initiative's **Relationships** tab, **Progress below** SHALL show only the detailed
progress reading: the percentage, the `done of total` count, the four stage counts and the bar. It
SHALL NOT render an item-count line, Waiting/Working/Finished line, risk/warning chips, filter
group or All children control. **Planned dates** SHALL follow **Progress below**, before **Breaks
down into**, which SHALL list every direct child in stage order; **Everyone involved** SHALL
follow the children.

#### Scenario: Reading Progress below

- **WHEN** a person opens Relationships for an initiative whose work carries risks
- **THEN** Progress below shows the percentage, done-of-total, four stage counts and bar
- **AND** no separate items-below line, Waiting/Working/Finished line, risk chips or filter group appear there
- **AND** every direct child is listed under Breaks down into without needing a reset

#### Scenario: The order below Progress below

- **WHEN** a person reads an initiative's Relationships tab
- **THEN** Planned dates follows Progress below and sits above Breaks down into
- **AND** Everyone involved follows the children
