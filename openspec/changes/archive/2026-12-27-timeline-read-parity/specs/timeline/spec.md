## REMOVED Requirements

### Requirement: The zoom control shows every step

**Reason**: Replaced by semantic calendar scales with Fit, which communicate the time unit rather than only pixel width.

**Migration**: See **The timeline scale offers semantic calendar steps** below; old `zoom` links map to a valid scale.

### Requirement: A Team or Portfolio timeline expands an initiative to its children

**Reason**: Portfolio boards read through their strategy map and do not offer the Timeline view; the Team timeline requirement is restated with that scope.

**Migration**: See **A Team timeline expands an initiative to its children** below.

## ADDED Requirements

### Requirement: The timeline scale offers semantic calendar steps

The timeline SHALL offer the semantic scales Day, Week, Month, Quarter and Year, showing all at once and marking the selected one, plus a Fit action that fits the work span. Changing the scale SHALL preserve the anchored day under the left edge of the axis, change the header bands and grid to the scale's unit, and keep the scale in the address. Pressing `+`/`-` SHALL step the scale, ⌘/Ctrl-wheel SHALL zoom, and `T` SHALL return to today. Old `zoom` links SHALL still open a valid scale.

#### Scenario: Choosing a semantic scale

- **WHEN** a person chooses Week on the timeline
- **THEN** the header ticks are week bands and the grid names week and month boundaries
- **AND** the day under the axis's left edge stays the same day
- **AND** the address names `scale=week`

#### Scenario: Fitting a long plan

- **WHEN** a person presses Fit
- **THEN** the axis fits the whole dated work into the visible chart
- **AND** the scale is chosen to keep the header legible and Fit is marked pressed

#### Scenario: A legacy zoom link

- **WHEN** a link names `zoom=compact` or `zoom=wide`
- **THEN** the timeline opens on a valid semantic scale and normalises the address

### Requirement: Timeline dependencies draw and flag date overlap

The timeline SHALL draw each wait-for link whose endpoint bars are both visible as an arrow from
blocker finish to dependent start, in a read-only toggleable layer. A line turns to the conflict
colour when the dependent starts before the blocker finishes; due dates are not scheduling
constraints. A legend SHALL name the colours, and selecting a line SHALL show both items and their
sequence or overlap reading.

#### Scenario: Reading a clear dependency

- **WHEN** a Program timeline shows a dependency whose dependent starts on or after the blocker finishes
- **THEN** an arrow is drawn between the bars
- **AND** the line uses the clear colour and the legend explains both colours

#### Scenario: Overlapping dependency dates

- **WHEN** the dependent target starts before the blocker target finishes
- **THEN** the dependency line is marked as a conflict in the overlap colour
- **AND** selecting the line names both items and says their target dates overlap

#### Scenario: Hiding dependencies

- **WHEN** a person turns the dependency layer off
- **THEN** dependency lines leave the chart while the plan stays unchanged

### Requirement: Timeline search and facets narrow the plan

The timeline SHALL offer a search field and a filter panel for board, owner, stage, priority,
warnings-only and hide-done, with an active result count and a Clear filters action. Filters
SHALL narrow rows before layout without changing the work or geometry; a matching descendant
keeps its swimlane heading as context. Search SHALL match title, description, board, type and
stage words. A filter that leaves no work SHALL show a filter-specific empty state above the grid.

#### Scenario: Searching the plan

- **WHEN** a person types words in the timeline search
- **THEN** only matching entries remain and their swimlanes stay as context
- **AND** the controls show the visible count against the total

#### Scenario: No matches

- **WHEN** the active search or filters match no work
- **THEN** the chart says no work matches these filters rather than claiming nothing is dated
- **AND** Clear filters restores the full plan

### Requirement: A Team timeline expands an initiative to its children

A Team board's timeline SHALL list its initiatives on their own rows and SHALL offer an expand
control when an initiative has descendants. It SHALL start with children folded away; expanding
SHALL show dated descendants — nested initiatives and cards — on indented rows with guides, and
collapsing SHALL hide them again. Opening a child row SHALL open its item panel, where its dates
can be changed.

#### Scenario: A Team board's timeline

- **WHEN** a person opens a Team board's timeline
- **THEN** each scheduled initiative keeps its own row
- **AND** its descendants are folded away until it is expanded

#### Scenario: Expanding an initiative

- **WHEN** a person expands an initiative with dated child cards
- **THEN** the child cards appear on indented rows beneath it with their dates
- **AND** opening a child row opens its panel, where its dates can be adjusted

#### Scenario: Collapsing an initiative

- **WHEN** a person collapses the initiative
- **THEN** its child rows disappear
- **AND** the initiative's own row and bar remain

### Requirement: A single-day target reads as a milestone

A target window of one day SHALL label itself **Milestone** in its row and tooltip. A due-only
item remains a **Due** date diamond and a due date beside a target window stays a separate promise.

#### Scenario: Reading a single-day target

- **WHEN** an item has the same target start and end day
- **THEN** its frozen row and tooltip call it a Milestone with that day
