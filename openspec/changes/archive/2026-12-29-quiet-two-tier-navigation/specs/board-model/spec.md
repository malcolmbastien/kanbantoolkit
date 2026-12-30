## MODIFIED Requirements

### Requirement: The board bar offers Edit layout before Board settings

The **Board** menu in the board bar SHALL offer **Edit layout** before **Board settings**, in the wide bar and narrow-window menu alike, and the command palette's action SHALL use the same words. **Edit layout** SHALL open the lane and flow editor; **Board settings** SHALL open the settings dialog. Their permissions SHALL NOT change.

#### Scenario: The pair, in order

- **WHEN** a person opens the Board menu on a board they may design and set up
- **THEN** **Edit layout** stands before **Board settings**

#### Scenario: The narrow window

- **WHEN** the bar's actions step into the More actions menu
- **THEN** **Edit layout** still precedes **Board settings** there

### Requirement: Board actions live in the board's secondary bar

On a wide window, **New card**, **New initiative** and a **Board** menu holding **Edit layout** then **Board settings** SHALL sit in the board's secondary bar, not the top bar; **Save** and **Cancel** replace the Board menu there during **Edit layout**. Create buttons SHALL keep visible words, with permissions and disabled states unchanged. A short-wide window SHALL keep the actions in its one-row secondary bar; a phone SHALL keep its top-bar **New** and **More**.

#### Scenario: A board on a wide window

- **WHEN** a person opens a team board on a wide window
- **THEN** the top bar has no **Card**, **Initiative**, **Edit layout** or **Board settings** button
- **AND** the secondary bar shows New card, New initiative and a Board menu with **Edit layout** before **Board settings**

#### Scenario: Editing a layout

- **WHEN** the person enters **Edit layout**
- **THEN** **Save** and **Cancel** appear in the secondary bar in place of the Board menu and **Save** starts disabled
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

## ADDED Requirements

### Requirement: The wide top bar groups secondary views in a Views menu

On a wide board, the top bar SHALL keep the Discovery/Delivery segmented toggle and place the other views in one **Views** menu grouped Analyze (Dashboard, Timeline, Planning, Flow) and Explore (Work map, Archive, Search); a single secondary view such as portfolio Search stays direct. The trigger SHALL show the active view's icon and label (or Views), and the menu SHALL use `menuitemradio` choices, close on Escape, outside press, scroll or resize, and move focus with arrow keys.

#### Scenario: Opening the Views menu

- **WHEN** a person opens the Views menu on a team board
- **THEN** Analyze and Explore headings precede their respective views
- **AND** the active view is checked and named by the trigger

#### Scenario: Choosing a view

- **WHEN** the person chooses Work map
- **THEN** the URL and board switch to Work map
- **AND** the trigger shows Work map's icon and label

#### Scenario: Dismissing the menu

- **WHEN** the person presses Escape, clicks outside, scrolls or resizes
- **THEN** the Views menu closes and focus returns to its trigger where appropriate
