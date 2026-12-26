## MODIFIED Requirements

### Requirement: Flow is per cards flow

A team board's Flow view SHALL read its cards flows, keeping each flow's own columns and cards apart,
and SHALL NOT count initiatives or archived work as throughput. Initiative delivery history and
forecasting SHALL be read on the separate Planning view, which counts completed initiatives including
archived delivered ones.

#### Scenario: Two cards flows on one board

- **WHEN** a board carries two cards flows
- **THEN** each flow's moves are read against its own columns

## ADDED Requirements

### Requirement: A program board's Flow compares its linked workflows

A **program** board SHALL offer a **Flow** view, and a **portfolio** board SHALL NOT. The program Flow
view SHALL read each active linked workflow independently from its owning board and compare them at
high level only, without detailed charts, a forecast or a CSV export. Readings SHALL NOT be summed
across workflows. Archived or missing source workflows SHALL be omitted, and an empty overview SHALL
say there are no linked workflows.

#### Scenario: Comparing linked workflows

- **WHEN** a program links cards and initiatives workflows and opens Flow
- **THEN** cards workflows appear under **Cards workflows** and initiatives workflows under
  **Initiatives workflows**
- **AND** no team chart, forecast or CSV export is offered

#### Scenario: Independently read workflows

- **WHEN** two linked workflows have different throughput and delivery times
- **THEN** each workflow shows its own readings
- **AND** no combined total or blended percentage is shown

#### Scenario: A portfolio has no Flow

- **WHEN** a portfolio board is opened or a `view=flow` link names it
- **THEN** it offers no **Flow** tab
- **AND** the link lands on its strategy map without a Flow view and normalises the URL

#### Scenario: A program with no linked workflows

- **WHEN** a program with no linked workflows opens Flow
- **THEN** the overview says there are no linked workflows yet

### Requirement: Program Flow shows high-level cards and initiatives readings

Each linked **cards** workflow SHALL show In flight, Delivered in the window, Lead time, Cycle time
and Flow efficiency, using the team Flow readings and naming thin samples. Each linked
**initiatives** workflow SHALL show Open committed initiatives, In Backlog, Delivered in the window,
Delivery time and Oldest open, using the Planning view's clocks with archived completed initiatives
included and discarded branches excluded.

#### Scenario: Linked cards workflow readings

- **WHEN** a program Flow overview reads a linked cards workflow
- **THEN** it shows in-flight and delivered counts, median lead and cycle times and flow efficiency
- **AND** a thin or empty time sample is said plainly rather than given an invented number

#### Scenario: Linked initiatives workflow readings

- **WHEN** a program Flow overview reads a linked initiatives workflow
- **THEN** it shows open, Backlog, delivered, delivery time and oldest-open readings
- **AND** its delivery sample follows the Planning clocks and sample size

### Requirement: Program Flow shares its window in the link

The program Flow view SHALL offer the same 4, 8, 12 or 26 week or all-history window as a team Flow,
SHALL apply it to deliveries and time samples, and SHALL keep it in the URL. In-flight and open
counts SHALL remain as of now.

#### Scenario: The shared window belongs to the link

- **WHEN** a person chooses a 4-week window on the program Flow view
- **THEN** the delivered and time readings narrow to that window
- **AND** the URL carries `range=4` and a reload restores the same reading
