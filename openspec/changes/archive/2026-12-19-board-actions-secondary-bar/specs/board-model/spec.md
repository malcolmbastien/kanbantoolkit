## ADDED Requirements

### Requirement: Board actions live in the board's secondary bar

On a wide window, **New card**, **New initiative**, **Edit layout** and **Board settings** SHALL
sit in the board's secondary bar, not the top bar; **Save** and **Cancel** replace the design
actions there during **Edit layout**. Create buttons SHALL keep visible words, with permissions and
disabled states unchanged. A short-wide window SHALL keep the actions in its one-row secondary
bar; a phone SHALL keep its top-bar **New** and **More**.

#### Scenario: A board on a wide window

- **WHEN** a person opens a team board on a wide window
- **THEN** the top bar has no **Card**, **Initiative**, **Edit layout** or **Board settings** button
- **AND** the secondary bar shows those actions with their words
- **AND** **Edit layout** stands before **Board settings**

#### Scenario: Editing a layout

- **WHEN** the person enters **Edit layout**
- **THEN** **Save** and **Cancel** appear in the secondary bar and **Save** starts disabled
- **AND** the top bar carries no **Save** or **Cancel** button

#### Scenario: Boards that make only some work

- **WHEN** a person opens a portfolio or a program board
- **THEN** the secondary bar offers only the actions that board permits
- **AND** a Viewer sees no create or design actions

#### Scenario: A short-wide window

- **WHEN** the window is wide but too short for the ordinary desktop row
- **THEN** the one-row secondary bar still carries the board actions

#### Scenario: A phone

- **WHEN** a person opens the board on a phone
- **THEN** the top bar keeps **New** and **More**
- **AND** **More** keeps **Board settings** and **Edit board**
