## ADDED Requirements

### Requirement: The edit-mode status badge is centred and reads edit mode

While Edit layout is open, the amber status badge SHALL read **edit mode** and SHALL NOT include
the words “unsaved changes”. On a wide window it SHALL sit in the middle of the board's secondary
bar, between the left-hand create actions and the right-hand reading and design controls, without
changing the bar's height, wrapping or action reachability. On a handheld screen the badge SHALL
stay in the bar's state slot and keep the same words.

#### Scenario: A wide board in Edit layout

- **WHEN** a person enters Edit layout on a wide window
- **THEN** the amber badge reads **edit mode**
- **AND** it sits between the create actions and the right-hand controls rather than at the far left
- **AND** the secondary bar stays on one row with every action reachable

#### Scenario: A handheld board in Edit layout

- **WHEN** a person enters Edit layout on a handheld screen
- **THEN** the amber badge reads **edit mode** in the bar's state slot

### Requirement: Remove lane wears the danger treatment in Layout options

In the **Layout options** menu, **Remove lane** SHALL wear the danger treatment: rose text and icon
with a rose hover ground when enabled, and a muted rose when disabled. A disabled **Remove lane**
SHALL keep its refusal reason.

#### Scenario: Removing an empty lane

- **WHEN** a person opens Layout options on a removable lane
- **THEN** **Remove lane** is rose and its hover ground is rose

#### Scenario: Refusing removal of an occupied lane

- **WHEN** a person opens Layout options on a cards lane holding cards
- **THEN** **Remove lane** is disabled in muted rose and still says why it cannot be removed

### Requirement: Edit-mode lane headers keep their content centred

In Edit layout, lane headers SHALL keep the same vertical height and centring as outside Edit
layout: a standard header's name and edit controls SHALL sit at the header's vertical midpoint, and
a WIP band SHALL stay flush with the header's top edge.

#### Scenario: A standard lane header

- **WHEN** a person enters Edit layout
- **THEN** each standard lane header has the same height as it had outside Edit layout
- **AND** its name and controls sit centred vertically within it

#### Scenario: An over-limit lane header

- **WHEN** a lane over its WIP limit is shown in Edit layout
- **THEN** its hazard band stays flush with the header's top edge
- **AND** the header keeps its read-mode height

## MODIFIED Requirements

### Requirement: Edit layout offers two controls on every editable lane

An editable lane header in Edit layout SHALL carry exactly two edit controls, in order: **Layout
options** and **Column properties**, shared by the cards flow, the initiatives flow and the
template editor. **Layout options** SHALL open an anchored menu of the lane's structural actions;
**Column properties** SHALL open the lane's settings popover.

#### Scenario: A lane header has two controls

- **WHEN** a person enters Edit layout on a board with cards and initiatives flows
- **THEN** each editable lane header shows only **Layout options** and **Column properties** in its edit control cluster, in that order
- **AND** pressing **Layout options** opens the lane's structural menu
- **AND** pressing **Column properties** opens the lane settings popover

#### Scenario: Column properties holds the fields, not removal

- **WHEN** a person opens Column properties on a cards cell
- **THEN** the popover edits its name, WIP limit, kind, policy and exit criteria
- **AND** **Remove lane** is offered in Layout options, not in the popover

#### Scenario: Layout options closes cleanly

- **WHEN** a person presses Escape, presses outside the open Layout options menu, or scrolls the board
- **THEN** the menu closes without changing the design
- **AND** Escape returns focus to the Layout options trigger
