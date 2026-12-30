## ADDED Requirements

### Requirement: Initiative card progress draws one discrete bar per delivery item

At **Full** and **Summary** detail, an initiative card SHALL draw one equal, separated dash per delivery item below it, grouped Done → In Progress → Committed (and legacy Backlog) in the unified stage palette. The dashes SHALL keep the title, accessible label, percentage and done/total count of the continuous bar. The drawer's **Progress below** and other readings SHALL keep the continuous stage-share bar. An initiative with no delivery leaves SHALL draw neither.

#### Scenario: An initiative card with four delivery items

- **WHEN** an initiative card shows four delivery items with none done, two In Progress and two Committed
- **THEN** its card face shows four equal separated dashes: two indigo, then two slate
- **AND** its accessible label reads `0 of 4 items done — 0 done, 2 in progress, 2 committed`
- **AND** Summary shows the same four dashes beside the percentage

#### Scenario: The detailed drawer reading

- **WHEN** the person opens the initiative's Relationships tab
- **THEN** Progress below keeps the continuous stage-share bar over the same counts
- **AND** the accessible counts still name how many items the initiative holds

#### Scenario: An empty initiative

- **WHEN** an initiative has no delivery leaves below it
- **THEN** it draws no dashes, no bar and no percentage
