## ADDED Requirements

### Requirement: Timeline colour lenses paint bars and carry a legend

The timeline SHALL offer a colour lens for stage (default), health, owner and board. The lens
SHALL paint every bar and milestone mark consistently and show a legend naming the values in
use; it SHALL be a reading only, never changing derived status, and SHALL survive in the page
address (`tlcolor`) and saved timeline views.

#### Scenario: Reading the health lens

- **WHEN** a person chooses Health in Colour by
- **THEN** bars with at-risk, watch or clear health paint in those tones
- **AND** the legend names those tones and the link carries `tlcolor=health`

#### Scenario: Owner lens on a plan with unassigned work

- **WHEN** a person chooses Owner in Colour by
- **THEN** each primary owner gets a stable palette colour and unassigned work reads Unassigned in the legend

### Requirement: Timeline dependency layers narrow and keep hidden endpoints visible

The timeline SHALL offer a conflicts-only toggle that hides clear dependency lines and notices
while leaving the underlying wait-for `ItemLink`s untouched. A dependency whose endpoint is in a
collapsed lane or scrolled outside the visible axis SHALL show a compact notice naming both
items; selecting the notice SHALL open the same dependency detail as the line. Dependency
visibility and the conflicts-only choice SHALL survive in the page address (`tldeps`,
`tlconflict`) and saved timeline views.

#### Scenario: Conflicts-only on a clean sequence

- **WHEN** a person turns Conflicts only on with only clear dependencies in view
- **THEN** the lines disappear and the links remain in the workspace
- **AND** the link carries `tlconflict=1`

#### Scenario: Collapsing a lane that holds both ends of a link

- **WHEN** a person collapses the lane holding a blocker and its dependent
- **THEN** the line is replaced by a compact notice naming the pair as hidden
- **AND** pressing the notice opens the dependency detail
