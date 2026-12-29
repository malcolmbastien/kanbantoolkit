## MODIFIED Requirements

### Requirement: Discovery options are organized by type and tags, not dependencies

Discovery options SHALL NOT have dependency links or a parent while in discovery, and SHALL NOT be
offered as a parent or dependency to other items. They MAY carry a card type, None, and tags; those
labels organize them before commitment. The card menu SHALL disable **Set parent** and **Remove
parent**, and the drawer SHALL omit **Parent** and **Dependencies** controls. API writes changing a
discovery option's parent SHALL be refused. A committed option starts with no dependency links
from its time in discovery.

#### Scenario: Organizing options

- **WHEN** a person sets an option's type or adds a tag in discovery
- **THEN** the label is saved as usual
- **AND** no dependency or parent control is offered on the option

#### Scenario: Disabled hierarchy actions on an option

- **WHEN** a person opens a discovery option's card menu
- **THEN** Set parent and Remove parent are disabled
- **AND** no child-card action is offered

#### Scenario: Discovery options stay out of other items' pickers

- **WHEN** a person opens another item's parent selector or Add a dependency picker
- **THEN** discovery options are not offered

#### Scenario: Parent writes are refused

- **WHEN** a client tries to set or clear a parent on a discovery option
- **THEN** the write is refused and no edge changes
