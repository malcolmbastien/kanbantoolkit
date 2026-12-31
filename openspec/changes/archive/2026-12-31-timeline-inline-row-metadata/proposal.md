# Proposal

## Why

Timeline label rows spent a third line on status, type/category, board and warning metadata, making
every row 92px tall and showing fewer kinds of work at once. The same facts fit beside the title.

## What Changes

- Remove the separate metadata row below the date fields on Timeline label rows.
- Show status through the stage dot's tooltip and accessible name, type/category as a compact
  coloured mark, board and owner text when applicable, the due-before-target warning as an amber
  mark with tooltip and screen-reader text, and swimlane counts beside the title.
- Reduce the fixed Timeline row height from 92px to 76px.

## Capabilities

### Modified Capabilities

- `timeline`: label metadata is inline on the title line and the row is shorter.

## Out of Scope

- The axis, bar geometry beyond the reduced row height, inline date fields or the undated tray.
