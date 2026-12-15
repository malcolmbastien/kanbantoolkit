# phone-layout Specification

## Purpose

How the app is drawn and operated in a narrow window, on a handheld screen and with touch: the
phone shell and sheets, one column at a time with a flow strip, moving and selecting cards by
touch, and the touch-target, field-size and no-hover floors that every screen answers to.

## Requirements

### Requirement: The app fits a phone screen

In a window from 360 CSS px wide the app SHALL never scroll sideways as a page. It SHALL fill the
visible viewport as the browser's own bars come and go, and keep its bars and its bottom controls
clear of the device's safe areas.

#### Scenario: A narrow window

- **WHEN** a person opens any view of the app in a window 360 px wide
- **THEN** the page does not scroll sideways

### Requirement: Controls are large enough to touch

On a device whose pointer is coarse, every control in a bar, a menu, a sheet, a panel's header and
a column's header SHALL be at least 44 by 44 CSS px. A control inside a card SHALL be at least 24
by 24 CSS px, the card itself being the larger target. A device with a fine pointer SHALL keep the
sizes it has.

#### Scenario: The board on a touch phone

- **WHEN** a person opens a board on a touch phone
- **THEN** every control in the top bar, the toolbar, the view bar and the column headers is at
  least 44 px wide and 44 px tall

#### Scenario: The same board with a mouse

- **WHEN** a person opens the same board in a wide window with a mouse
- **THEN** the controls are the size they were

### Requirement: Typing does not zoom the page

On a device whose pointer is coarse, every text field, select and editable region SHALL be drawn
with a font size of at least 16 CSS px, so that focusing it does not make the browser zoom.

#### Scenario: A field on a touch phone

- **WHEN** a person on a touch phone focuses the card panel's comment field
- **THEN** the field's font size is at least 16 px

### Requirement: Nothing needs hover or a keyboard

On a device without hover, anything the app reveals on hover SHALL be visible or reachable by a
tap. The card's menu, multi-select and the command palette SHALL each have a way in that needs
neither a right click nor a key. A hint that names a key SHALL NOT be shown on a coarse pointer.

#### Scenario: A checklist item on touch

- **WHEN** a person on a touch phone looks at a checklist item in the card panel
- **THEN** its remove control is visible without hovering

#### Scenario: The command palette on touch

- **WHEN** a person on a touch phone opens More and chooses Commands
- **THEN** the command palette opens, with a visible control that closes it

### Requirement: A narrow window has its own top bar and view bar

In a window under 640 px wide the top bar SHALL stay one row that does not scroll, show the board's
name, and offer New, the inbox and More. The board's views SHALL be a bar at the bottom edge, each
with its icon and its name, the current one marked. More SHALL offer everything the wide bar
offers that the narrow one does not show.

#### Scenario: The board's name

- **WHEN** a person opens the board Team Atlas in a window 390 px wide
- **THEN** the top bar shows the name Team Atlas in full

#### Scenario: Changing the view

- **WHEN** the person taps Timeline in the bottom bar
- **THEN** the timeline is shown and Timeline is marked as the current view

#### Scenario: What the narrow bar leaves out

- **WHEN** the person opens More
- **THEN** it offers the search over the workspace, Commands, Archive, Board settings and Edit board

#### Scenario: A wide window

- **WHEN** the window is 1280 px wide
- **THEN** there is no bottom bar and the views are in the top bar

### Requirement: Menus are sheets in a narrow window

In a window under 640 px wide a menu SHALL open as a sheet that rises from the bottom edge across
the full width. A sheet SHALL have a visible Close, SHALL close on a tap outside it and on Escape,
and SHALL show a sub-menu in place of its content with a Back that returns.

#### Scenario: More is a sheet

- **WHEN** a person taps More in a window 390 px wide
- **THEN** a sheet spans the window's width at its bottom edge and has a Close control

#### Scenario: Leaving a sheet

- **WHEN** the person taps the dimmed page above the sheet
- **THEN** the sheet closes

### Requirement: Panels cover a handheld screen

On a handheld screen — a window under 640 px wide, or under 480 px tall — the card panel, the
filters, the board's activity and My work SHALL each cover the whole screen. Each SHALL have a
visible Close of at least 44 px, and the board behind it SHALL NOT be reachable until it is closed.

#### Scenario: A card on a phone

- **WHEN** a person taps a card in a window 390 px wide
- **THEN** the card panel covers the screen, and its type, its title and its Close are not covered
  by anything

#### Scenario: Closing the panel

- **WHEN** the person taps Close
- **THEN** the board is shown where it was

#### Scenario: A phone on its side

- **WHEN** a person taps a card in a window 844 px wide and 390 px tall
- **THEN** the card panel covers the screen

### Requirement: The board's toolbar is one row on a handheld screen

On a handheld screen the board's toolbar SHALL be one row. It SHALL name the current detail level
and let a person change it, offer the filters with the number that are active, and keep
Connections, Archive done and Activity under one control.

#### Scenario: The toolbar on a phone

- **WHEN** a person opens a board in a window 390 px wide
- **THEN** the toolbar is one row no taller than 56 px

#### Scenario: Changing the detail level

- **WHEN** the person opens the detail control and chooses Compact
- **THEN** the board is drawn at Compact and the control names Compact

### Requirement: A flow shows one column at a time on a handheld screen

On a handheld screen, at Compact, Summary and Full, each flow SHALL show one column at a readable
width, with the next column's edge in view, and SHALL come to rest on a column when scrolled
sideways. A strip SHALL name every column of the flow with its count and its WIP state, mark the
one in view, and bring a column into view when its name is tapped. Mini SHALL show the flow's
columns side by side.

#### Scenario: Reading a column

- **WHEN** a person opens a board at Summary in a window 390 px wide
- **THEN** the first column of the cards flow is at least 300 px wide and the second column's edge
  is visible

#### Scenario: Jumping to a column

- **WHEN** the person taps Done in the flow's column strip
- **THEN** the Done column is in view and Done is marked in the strip

#### Scenario: Swiping

- **WHEN** the person swipes the flow sideways and lets go
- **THEN** the flow comes to rest with a column at its left edge

#### Scenario: The overview

- **WHEN** the person chooses Mini on a board whose cards flow has four columns
- **THEN** all four columns are visible at once

### Requirement: A card is moved by touch

On a touch device a card SHALL be lifted by pressing and holding it, and a swipe that starts on a
card SHALL scroll. While a card is held at the side edge of a flow, the next column SHALL come into
view. A card SHALL also be movable to a named column without dragging, from its menu and from the
card panel. A move by touch SHALL obey the same rules as a move by mouse.

#### Scenario: A swipe on a card scrolls

- **WHEN** a person swipes sideways starting on a card
- **THEN** the flow scrolls and the card stays in its column

#### Scenario: Press, hold and drag

- **WHEN** a person presses a card for half a second, drags it to the next column and lets go
- **THEN** the card is in that column

#### Scenario: A column that is not on screen

- **WHEN** a person holds a lifted card at the right edge of the flow
- **THEN** the next column comes into view and the card can be dropped into it

#### Scenario: Moving without dragging

- **WHEN** a person opens a card's menu, chooses Move to and picks Done
- **THEN** the card is in Done

#### Scenario: Moving from the card panel

- **WHEN** a person opens a card, opens its Column control and picks In Progress
- **THEN** the card is in In Progress and the control names In Progress

### Requirement: The card menu and selection work by touch

On a touch device, pressing and holding a card and letting go without moving SHALL open the card's
menu. The menu SHALL offer Select, which starts a selection with that card. While a selection
exists, a tap on a card SHALL add it to or take it out of the selection, and the bulk bar SHALL
offer Done, which ends the selection.

#### Scenario: The menu by touch

- **WHEN** a person presses and holds a card and lets go without moving
- **THEN** the card's menu opens as a sheet named after the card

#### Scenario: Selecting two cards

- **WHEN** the person chooses Select and then taps a second card
- **THEN** the bulk bar counts two cards and the card panel has not opened

#### Scenario: Ending the selection

- **WHEN** the person taps Done in the bulk bar
- **THEN** nothing is selected and a tap on a card opens it again

### Requirement: Every view fits a narrow window

In a window under 640 px wide, a table of work SHALL be drawn as a list in which each row keeps its
title and its state readable without scrolling sideways. The timeline SHALL give the chart at least
half the window's width. A chart SHALL be drawn for the width it has, with labels no smaller than
11 px.

#### Scenario: The archive on a phone

- **WHEN** a person opens the archive in a window 390 px wide
- **THEN** each archived card is one list row with its title in full view, and nothing scrolls
  sideways

#### Scenario: The timeline on a phone

- **WHEN** a person opens the timeline in a window 390 px wide
- **THEN** the chart beside the labels is at least 195 px wide

#### Scenario: The search results on a phone

- **WHEN** a person searches the board in a window 390 px wide
- **THEN** each result is one list row and the results do not scroll sideways
