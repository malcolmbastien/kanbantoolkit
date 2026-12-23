## ADDED Requirements

### Requirement: Item dates are real calendar days

Target start, target end and due date SHALL be a real `YYYY-MM-DD` calendar day or empty; any other
value SHALL be refused before anything is stored. The rule SHALL hold in the model, server and API,
not only the date inputs. A due date need not fall inside the target window — a promise before the
plan is a warning, never a refusal. A legacy stored value that is not a real day SHALL stay
readable until a target date changes.

#### Scenario: A date that is not a real day is refused

- **WHEN** a caller supplies an impossible calendar day such as `2026-02-30` or a non-date value in
  the drawer, bulk bar, card menu, API or workspace write
- **THEN** no date is stored and the previous value stays
- **AND** the API and workspace write answer `422`

#### Scenario: A promise before the plan is a warning, not a refusal

- **WHEN** a person sets a due date before the card's target window
- **THEN** the due date is stored
- **AND** the card shows **Due before target** rather than refusing the date

#### Scenario: A legacy stored non-day stays readable

- **WHEN** an item stored by an older version carries a target value that is not a real day and a
  write changes neither target date
- **THEN** the item remains readable and the unrelated write is allowed

### Requirement: A target window never runs backwards

When both target dates are present, target start SHALL be on or before target end; equal days form
a one-day window and either side alone stays open-ended. A write that would reverse the window SHALL
be refused before anything is stored, leaving the item or selection unchanged, in every surface and
write path; a bulk write refuses the whole selection. A legacy stored reversed window remains
readable until a target date changes.

#### Scenario: The drawer refuses a target start after the target end

- **WHEN** a person enters a target start later than the card's target end in the drawer
- **THEN** the target start is not stored and the field keeps its previous value
- **AND** an inline message says target start must be on or before target end

#### Scenario: The drawer refuses a target end before the target start

- **WHEN** a person enters a target end earlier than the card's target start in the drawer
- **THEN** the target end is not stored and the field keeps its previous value
- **AND** an inline message names the target start as the date to respect

#### Scenario: The card menu keeps its date control open on a refusal

- **WHEN** a person sets a target date in the card menu that would reverse the window
- **THEN** the value is not stored and the date control stays open
- **AND** an inline message says why the date was refused

#### Scenario: Bulk target dates refuse the whole selection

- **WHEN** a person sets a target start or target end for several cards and any selected card
  would have a reversed window
- **THEN** no selected card's date changes
- **AND** an inline message names how many cards conflict

#### Scenario: Equal days and open ends are valid

- **WHEN** a person sets target start and target end on the same day, or clears one side
- **THEN** the date is stored and the window is a one-day or open-ended plan

#### Scenario: API and workspace item writes refuse a reversed window

- **WHEN** an API or workspace item write supplies a target start after the target end
- **THEN** the write is refused with `422` and the item stays as it was

#### Scenario: A legacy stored reversed window stays readable

- **WHEN** an item stored by an older version carries a reversed target window and a write changes
  neither target date
- **THEN** the item remains readable and the unrelated write is allowed
- **AND** changing a target date on that item brings the window under the rule
