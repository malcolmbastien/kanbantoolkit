## MODIFIED Requirements

### Requirement: A warning's reasons stay reachable

Moving or removing a warning badge SHALL NOT remove its reason. Each badge keeps its title, child
pip previews name their warnings, Mini, Compact and Summary readings keep their reasons in hover
and accessible names, and the drawer keeps every reason. A blocked card's hover reading SHALL frame
the popup in rose-300 and show one rose-100 **Blocked** callout with a rose-200 border under the
title, with the recorded reason when present; remaining findings stay in the warning list.

#### Scenario: Reading the reason

- **WHEN** a reader hovers or focuses a moved warning badge
- **THEN** its reason is given in the same words as before

#### Scenario: Reading a blocked card's hover reading

- **WHEN** a reader hovers or focuses a blocked card at Compact or Mini
- **THEN** the popup has a rose-300 border and a dedicated rose-100 Blocked callout under the title
- **AND** the recorded blocker reason appears in that callout when present, with no empty reason line when absent
- **AND** remaining warnings stay under Why it is marked without repeating Blocked
