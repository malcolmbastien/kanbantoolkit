# appearance Specification

## Purpose

Defines the theme the app is drawn in — light or dark — who chooses it, where the choice is kept, and what the dark theme must keep readable.

## Requirements

### Requirement: The app is drawn light or dark

The app SHALL be drawn in one of two themes, light or dark. A person SHALL choose among three
answers: **System**, **Light** and **Dark**. System SHALL be the answer when nothing has been
chosen, and it SHALL draw the theme the device asks for and follow the device when that changes.
Light and Dark SHALL draw that theme whatever the device asks for. The theme SHALL apply to every
view of the app, to the item panel and to every dialog and menu.

#### Scenario: Nothing has been chosen on a dark device

- **WHEN** a person opens the app on a device set to dark, having chosen nothing
- **THEN** the app is drawn dark

#### Scenario: Dark is chosen on a light device

- **WHEN** a person on a device set to light chooses Dark
- **THEN** the app is drawn dark at once, without a reload

#### Scenario: The device changes while the answer is System

- **WHEN** the answer is System and the device changes from light to dark
- **THEN** the app is drawn dark without a reload

#### Scenario: The device changes while the answer is Light

- **WHEN** the answer is Light and the device changes from light to dark
- **THEN** the app is still drawn light

### Requirement: The appearance is chosen from the top bar and the command palette

The top bar SHALL carry one appearance control on every view. It SHALL show the answer in force,
its accessible name SHALL say that answer and the answer the next press chooses, and each press
SHALL step to the next answer in the order System, Light, Dark, and back to System. Where the bar
is too narrow for the control it SHALL be offered in the bar's **More** menu instead. The command
palette SHALL offer each of the three answers by name.

#### Scenario: Stepping through the answers

- **WHEN** a person presses the appearance control three times, starting from System
- **THEN** the answer is Light, then Dark, then System again

#### Scenario: The control names what it does

- **WHEN** the answer is Light
- **THEN** the control's accessible name says the appearance is Light and that pressing it switches to Dark

#### Scenario: A narrow bar

- **WHEN** the window is too narrow for the bar's wide layout
- **THEN** the More menu offers the appearance and choosing it steps to the next answer

#### Scenario: The palette

- **WHEN** a person types "dark" in the command palette and runs "Appearance: Dark"
- **THEN** the app is drawn dark

### Requirement: The wide top bar's appearance control sits after Board settings

On a wide top bar, the appearance button SHALL sit immediately to the right of **Board settings**
when that control is offered. Where **Board settings** is not offered, the appearance button SHALL
keep its place among the bar's right-hand actions. Moving it SHALL NOT change the control's
accessible name, cycling order, remembered choice or narrow-bar **More** menu.

#### Scenario: A board's wide top bar

- **WHEN** a person opens a board on a wide screen
- **THEN** the appearance button sits to the right of **Board settings**
- **AND** pressing it still steps through System, Light and Dark

#### Scenario: No Board settings control

- **WHEN** the wide top bar does not offer **Board settings**, such as in **Edit layout** or on
  workspace home
- **THEN** the appearance button is still offered at the right-hand actions

### Requirement: The appearance is remembered in this browser

The chosen answer SHALL be remembered in the browser it was chosen in and SHALL still be in force
after a reload. A change made in one tab SHALL reach the app's other open tabs in that browser.
When the browser refuses to store the answer, it SHALL still be drawn for that visit.

#### Scenario: A reload

- **WHEN** a person chooses Dark and reloads the page
- **THEN** the app is drawn dark and the control shows Dark

#### Scenario: Back to System

- **WHEN** a person who chose Dark steps the control back to System
- **THEN** nothing is remembered and the app follows the device again

### Requirement: The appearance is not part of the workspace

The answer SHALL NOT be part of the workspace: it SHALL NOT be written to a workspace export, SHALL
NOT be sent to an instance's server, and resetting or replacing the workspace SHALL NOT change it.
Choosing it SHALL NOT change a placement, a rollup, a limit, a warning or any other fact about the
work.

#### Scenario: Resetting the demo

- **WHEN** a person has chosen Dark and resets the demo data
- **THEN** the app is still drawn dark

#### Scenario: An export

- **WHEN** a person has chosen Dark and exports the workspace
- **THEN** the exported file says nothing about the appearance

### Requirement: The dark theme is composed in planes

In the dark theme the page's ground SHALL be the darkest plane, a card and a panel SHALL be lighter
than the ground they lie on, and the veil behind a dialog SHALL darken the page behind it.

#### Scenario: A card on the board

- **WHEN** a board is drawn dark
- **THEN** each card is lighter than the ground it lies on

#### Scenario: A dialog

- **WHEN** a dialog opens in the dark theme
- **THEN** the veil is darker than the page's ground, and the dialog is lighter than the veil

### Requirement: The dark theme keeps the app readable and its signals recognisable

Text in the dark theme SHALL meet the same contrast floor as in the light theme: 4.5:1 against the
ground it is drawn on, for text that is not deliberately receded as disabled or dimmed. A colour
that carries meaning — a stage, a card type, a tag, a blocked card, a column over its WIP limit, an
overdue date — SHALL keep the hue it has in the light theme. White words on a solid fill SHALL stay
white on that fill.

#### Scenario: A card's title

- **WHEN** a board is drawn dark
- **THEN** a card's title meets the contrast floor against the card

#### Scenario: A column over its limit

- **WHEN** a column is over its WIP limit in the dark theme
- **THEN** its header is the same red hazard band as in the light theme, with white words

#### Scenario: A type and a tag

- **WHEN** a card of a blue type with a red tag is drawn dark
- **THEN** its type chip is blue and its tag is red, and both meet the contrast floor

### Requirement: The dark theme lifts cards clear of their columns

In the dark theme the page's grounds and surfaces SHALL be lighter than the previous near-black
set, and a card's surface SHALL be visibly lighter than the column surface it sits in. The dark
hierarchy SHALL stay ground below column below card. Cells, bands, borders, chips and text SHALL
remain distinguishable, and text and signal colours SHALL keep the existing contrast floor.

#### Scenario: A card in its column

- **WHEN** a board is drawn in the dark theme
- **THEN** the card surface is lighter than the ground and lighter than the column behind it
- **AND** the card's title remains at or above the contrast floor against the card

#### Scenario: A blocked or tinted card

- **WHEN** a blocked card or a card with a type tint is drawn in the dark theme
- **THEN** it stays distinguishable inside the same column
- **AND** its words remain readable

#### Scenario: Dark surfaces in code and CSS agree

- **WHEN** the dark card surface is used by script-computed tint colours
- **THEN** its value matches the dark theme's `--color-surface` token
