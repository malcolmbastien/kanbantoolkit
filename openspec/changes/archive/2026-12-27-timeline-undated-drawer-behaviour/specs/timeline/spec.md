## ADDED Requirements

### Requirement: Timeline undated selection aligns the side drawer

Activating a swimlane's undated count SHALL align the side drawer with what is selected. A lane
with one undated item SHALL select that card, outline it alone and open its drawer. A lane with
several undated items SHALL highlight its undated cards, close any open drawer that does not show
one of them, and leave an open drawer that already shows one of them. Selecting an undated card
SHALL open that card's drawer and outline it alone.

#### Scenario: One undated item in the lane

- **WHEN** a person activates the undated count for a lane with one undated card
- **THEN** that card is outlined and its side drawer opens

#### Scenario: Several undated items in the lane

- **WHEN** a drawer shows an unrelated item and the person activates a lane with several undated
  cards
- **THEN** those cards are highlighted and the unrelated drawer closes

#### Scenario: Selecting an undated card

- **WHEN** a person selects one of the undated cards
- **THEN** that card is outlined alone and its side drawer opens
