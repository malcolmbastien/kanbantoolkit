## REMOVED Requirements

### Requirement: Relationship rows name their kinds and risk chips carry no heading

**Reason**: Risk chips no longer appear under **Progress below**; risks remain in the drawer's
warning summary.

**Migration**: See **Relationship rows name their kinds** and **Progress below shows only the
progress detail**.

### Requirement: Risk chips sit directly above the child list they narrow

**Reason**: Progress below no longer filters the direct children; the whole list is always shown.

**Migration**: See **Progress below shows only the progress detail**.

## ADDED Requirements

### Requirement: Relationship rows name their kinds

In **Relationships**, the objective row SHALL label itself **Objective · period**, and every
**Rolls up to** chain row SHALL name its issue type and kind beneath its title, matching the
direct parent row.

#### Scenario: Reading the objective and chain rows

- **WHEN** a person opens Relationships for an item whose chain serves an objective
- **THEN** the objective row reads **Objective · period**
- **AND** each chain row names its issue type and kind beneath the title

### Requirement: Progress below shows only the progress detail

In an initiative's **Relationships** tab, **Progress below** SHALL show only the detailed reading
of the progress bar: the percentage, item count, stage counts, bar and Waiting/Working/Finished
split. It SHALL NOT render risk or warning chips, a risk-filter group or an All children control.
**Breaks down into** SHALL always list every direct child in stage order, and **Planned dates**
SHALL follow it.

#### Scenario: Reading Progress below

- **WHEN** a person opens Relationships for an initiative whose work carries risks
- **THEN** Progress below shows the percentage, counts, bar and waiting/working/finished split
- **AND** no risk chips or filter group appear there
- **AND** every direct child is listed under Breaks down into without needing a reset

#### Scenario: The order below Progress below

- **WHEN** a person reads an initiative's Relationships tab
- **THEN** Breaks down into follows Progress below
- **AND** Planned dates follows the children
