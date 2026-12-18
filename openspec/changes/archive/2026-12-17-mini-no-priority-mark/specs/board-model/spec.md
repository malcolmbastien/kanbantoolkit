## MODIFIED Requirements

### Requirement: A card's priority mark is legible at a glance

A card's priority SHALL be drawn as a bold chevron mark with a strong tone: Urgent rose, High
amber, Medium sky and Low slate, each at the seventh step of its hue. At Full, Summary, the Mini
hover layer and pip previews the icon SHALL be 16px at stroke width 2.75. The Mini tile SHALL NOT
draw a priority mark. The mark SHALL keep its accessible name and title and SHALL NOT change the
card's fields, status, rollup, WIP or filters.

#### Scenario: A High card at Full or Summary

- **WHEN** a High-priority card is drawn at Full or Summary detail
- **THEN** its priority icon is 16px with a 2.75 stroke in the stronger amber tone
- **AND** its accessible name reads `Priority: High`

#### Scenario: A priority card at Mini

- **WHEN** a priority card is drawn at Mini detail
- **THEN** its tile draws no priority mark
- **AND** its hover reading shows the 16px priority mark

#### Scenario: Every priority has a stronger tone

- **WHEN** cards carry Urgent, Medium and Low priority
- **THEN** their marks use the 700-step rose, sky and slate tones respectively
