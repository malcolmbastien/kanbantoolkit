## ADDED Requirements

### Requirement: Switching between Discovery and Delivery sweeps the entering board in

A direct switch between a board's **Discovery** and **Delivery** views SHALL animate the entering
view with a directional sideways slide and fade: **Delivery** enters from the right when coming
from **Discovery**, and **Discovery** enters from the left when coming from **Delivery**, over
roughly 240ms. Other view changes SHALL arrive without the slide. With reduced motion requested, the
change SHALL be instant. The swap SHALL remain a view change with no change to the board's data,
URL contract or focus rules.

#### Scenario: Opening Delivery from Discovery

- **WHEN** a person switches from Discovery to Delivery on the same board
- **THEN** the Delivery view slides in from the right and fades in
- **AND** the URL and board state reflect Delivery immediately

#### Scenario: Returning to Discovery

- **WHEN** a person switches from Delivery back to Discovery
- **THEN** the Discovery view slides in from the left and fades in

#### Scenario: Another view

- **WHEN** a person switches from Discovery or Delivery to another board view
- **THEN** the incoming view arrives without the Discovery/Delivery slide

#### Scenario: Reduced motion

- **WHEN** the system asks for reduced motion
- **THEN** the view swap happens instantly without the slide
