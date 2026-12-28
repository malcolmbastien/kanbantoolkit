## ADDED Requirements

### Requirement: Timeline rows focus their bars from the label column

Every Timeline label row with a plotted bar SHALL offer a subtle focus control naming the item.
Activating it SHALL scroll the axis so that row's bar sits in the middle of the visible chart. The
chart SHALL NOT draw floating left or right edge indicators for off-screen bars.

#### Scenario: Focusing an off-screen bar

- **WHEN** a person activates the focus control on a label row whose bar is outside the visible axis
- **THEN** the axis scrolls so the bar is centred in view
- **AND** no floating edge indicator is drawn

#### Scenario: Reading the chart without bars

- **WHEN** a Timeline bar lies outside the current scroll slice
- **THEN** no floating left or right indicator appears over the chart
