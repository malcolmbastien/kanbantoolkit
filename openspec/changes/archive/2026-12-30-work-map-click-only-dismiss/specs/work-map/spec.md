## ADDED Requirements

### Requirement: Work map panel and selection changes complete on click

The Work map SHALL clear or change map selection and dismiss the card drawer in the same completed
click. Pointer-down alone SHALL change neither panel.

#### Scenario: Pressing and releasing the empty canvas

- **WHEN** a person presses the Work map canvas while a card drawer and a team-dependency selection are open
- **THEN** both panels remain in place while the pointer is down
- **AND** releasing the click clears the map selection and dismisses the card drawer together

#### Scenario: Clicking another Work map control

- **WHEN** a person clicks a Work map control or inspector control that is not a work-item open action while a card drawer is open
- **THEN** the card drawer dismisses on that click
- **AND** pointer-down alone changes nothing

### Requirement: Work map open actions act on click

Pressing a Work map work-item open action on pointer-down SHALL change nothing; completing its
click SHALL switch the card drawer to another work item or dismiss it when the same item is open.

#### Scenario: Work-item open actions switch or toggle

- **WHEN** a person clicks an open action for another work item, or for the same work item
- **THEN** the card drawer switches to the other item or dismisses, respectively
