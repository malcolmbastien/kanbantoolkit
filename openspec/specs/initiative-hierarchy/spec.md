# initiative-hierarchy Specification

## Purpose

Defines the one hierarchy position an initiative can occupy: a root that serves an objective, a child that inherits one, or neither — never both.

## Requirements

### Requirement: A mapped initiative stays a root

An initiative mapped to an objective SHALL NOT be given a parent initiative.

#### Scenario: The drawer refuses a mapped initiative

- **WHEN** a person opens the Parent section of an initiative that serves an objective
- **THEN** it explains that the initiative stays top-level and offers to clear the objective
- **AND** it does not draw a parent picker with no candidates

#### Scenario: The card menu does not start a dead pick

- **WHEN** a person opens the card menu for a mapped initiative
- **THEN** it names the objective that keeps the initiative at the top
- **AND** it does not offer `Set parent…`

#### Scenario: The store refuses the write

- **WHEN** a mapped initiative is asked to roll up under another initiative by any path
- **THEN** the parent is not changed
- **AND** the refusal names the objective and the way to resolve it

### Requirement: Clearing the objective enables a parent

An initiative that no longer serves an objective SHALL be eligible for a parent, subject to the other hierarchy rules.

#### Scenario: Clearing the objective

- **WHEN** a person clears a mapped initiative's objective
- **THEN** the parent picker opens with the initiatives that can be its parent
- **AND** the initiative can then be rolled up under one of them

### Requirement: A nested initiative does not also serve an objective

An initiative with a parent SHALL inherit that parent's objective through the decomposition and SHALL NOT be mapped separately.

#### Scenario: A nested initiative in the Strategic impact section

- **WHEN** a person reads the Strategic impact section of a nested initiative
- **THEN** it says the parent carries the objective
- **AND** it offers no objective picker

### Requirement: An objective on a card's chain opens its portfolio board

When a card or initiative in the hierarchy serves an objective, its objective row under
**Relationships → Rolls up to** SHALL open a portfolio board at that objective. The target SHALL be
the current portfolio board when the reader is on one, else the first active portfolio board in the
workspace. The side drawer SHALL close and the objective SHALL be brought into view. With no
portfolio board in the workspace the row SHALL remain non-actionable and say objectives live on a
portfolio board.

#### Scenario: From a team or program board

- **WHEN** a person opens a mapped initiative or a card beneath it and chooses its objective row
- **THEN** the portfolio board loads and its strategy map brings that objective into view
- **AND** the side drawer is closed

#### Scenario: Already on a portfolio board

- **WHEN** the reader is already on a portfolio board and chooses the objective row
- **THEN** the board stays in place and scrolls to that objective

#### Scenario: No portfolio board exists

- **WHEN** the workspace has no portfolio board
- **THEN** the objective row is not actionable and says objectives live on a portfolio board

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

### Requirement: Only an initiative breaks down into items

In the card drawer's **Relationships** tab, a card SHALL NOT show a **Breaks down into** section,
because a parent must always be an initiative and a card can never have children. The card keeps
its parent chain, dependencies and card mentions. An initiative with nothing below it keeps the
empty **Breaks down into** section, saying nothing sits there yet.

#### Scenario: A card's Relationships tab

- **WHEN** a person opens a card's **Relationships** tab
- **THEN** the tab shows the parent chain, dependencies and card mentions
- **AND** it shows no **Breaks down into** heading or empty child message

#### Scenario: An initiative with nothing below it

- **WHEN** a person opens the **Relationships** tab of an initiative with no children
- **THEN** **Breaks down into** announces that nothing sits under it yet
