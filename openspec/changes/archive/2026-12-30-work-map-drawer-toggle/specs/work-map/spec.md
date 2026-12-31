## ADDED Requirements

### Requirement: Work map open actions switch, toggle and dismiss the card drawer

From a team or Program Work map inspector, pressing an open action for another item SHALL switch the
open card drawer to that item without first closing it. Pressing the same open action while that item
is already open SHALL dismiss the card drawer. Pressing anywhere else in the Work map inspector
SHALL dismiss the card drawer while leaving the Work map and its selection in place.

#### Scenario: Switching work items

- **WHEN** a person opens one work item from a Work map inspector and then presses an open action for another
- **THEN** the card drawer stays open on the second item

#### Scenario: Pressing the same work item again

- **WHEN** a person presses the open action for the work item already shown in the card drawer
- **THEN** the card drawer dismisses

#### Scenario: Pressing elsewhere in the inspector

- **WHEN** a card drawer is open beside a Work map inspector and the person presses empty or non-action space in that inspector
- **THEN** the card drawer dismisses
- **AND** the Work map and inspector remain in place

