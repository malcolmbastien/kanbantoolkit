## ADDED Requirements

### Requirement: A parent pick chooses among every visible initiative it can attach to

While a parent pick is active, every visible active initiative that `canSetParent` accepts SHALL
be a choice, whether it sits in the viewed board's own initiatives flow or in a linked band on a
programme board. The current parent and any initiative the rule refuses SHALL stay receded, and
clicking one SHALL leave the mode open. Clicking a valid initiative SHALL form the edge, close the
pick and open no drawer.

#### Scenario: A programme board's own initiative chooses a linked band's initiative

- **WHEN** a person starts Set parent on a programme board's own initiative and clicks an
  initiative in a linked band that the rule accepts
- **THEN** the band's initiative is lit, the click sets the parent, and the pick closes
- **AND** the source card says what it rolls up to and no drawer opens

#### Scenario: A band's initiative chooses another band's initiative

- **WHEN** a person starts Set parent on a band's initiative on a programme board and clicks an
  initiative in another linked band that the rule accepts
- **THEN** that initiative is a usable parent and clicking it sets the parent

### Requirement: Pick modes suppress the card context menu

While a parent pick or a child pick is active, activating the card context menu SHALL NOT open it,
including from a valid candidate for the pick. The mode SHALL remain active and no drawer SHALL
open. Once the pick ends by choosing a target, pressing Escape or pressing Cancel, the card
context menu SHALL open normally again.

#### Scenario: Right-clicking during Set parent

- **WHEN** a parent pick is active and a person right-clicks a lit candidate initiative or card
- **THEN** no card menu opens and the pick stays active
- **AND** after choosing the parent, right-clicking opens the menu again

#### Scenario: Right-clicking during Connect a card

- **WHEN** a child pick is active and a person right-clicks a lit candidate card
- **THEN** no card menu opens and the pick stays active
- **AND** Escape ends the pick and right-clicking opens the menu again
