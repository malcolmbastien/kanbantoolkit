## MODIFIED Requirements

### Requirement: A warning's reasons stay reachable

Moving or removing a warning badge SHALL NOT remove its reason. Each badge keeps its title, child pip previews name their warnings, Mini, Compact and Summary readings keep their reasons in hover and accessible names, and the drawer keeps every reason: a blocked item in its **Blocked** callout and the remaining findings in the warning section.

#### Scenario: Reading the reason

- **WHEN** a reader hovers or focuses a moved warning badge
- **THEN** its reason is given in the same words as before

## ADDED Requirements

### Requirement: A blocked item states itself once in the item panel

An active blocked card or initiative SHALL show its state once, in a **Blocked** callout under the title: ban mark, **Blocked**, the recorded reason when present, and **Unblock** when the panel is editable. The callout SHALL stay in the header on every tab. The warning summary SHALL count and list only the remaining findings, never a duplicate **Blocked** row. Without a reason SHALL draw no empty line; archived items SHALL show neither callout nor warnings.

#### Scenario: A blocked card with a reason and another warning

- **WHEN** a blocked card has a blocker reason and one other warning
- **THEN** the drawer shows one **Blocked** callout under the title with the reason and **Unblock**
- **AND** the warning summary reads **1 warning** and lists the other finding alone

#### Scenario: A block with no reason

- **WHEN** a card is marked blocked without a reason
- **THEN** the callout shows **Blocked** and **Unblock**
- **AND** no empty reason line is drawn

#### Scenario: Unblocking from the callout

- **WHEN** a person presses **Unblock** in the callout
- **THEN** the callout disappears and **Mark blocked** is offered again
- **AND** the remaining warnings keep their count and rows

#### Scenario: Blocking from the header

- **WHEN** a person marks an unblocked item blocked with a reason
- **THEN** one callout appears under the title with that reason
- **AND** the blocker is not added to the warning summary
