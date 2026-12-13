# Proposal

## Why

The entry's person control is a native select laid invisibly over an icon — functionally direct, visually bare: the browser's dropdown shows names and nothing else, at the browser's alignment, with no faces. Every other people choice in the app (the drawer's People field, its picker) leads with the person's avatar and a name in a tidy row. Assigning a sub-task is the same choice and should look like it.

## What Changes

- The person control on a checklist entry becomes a button showing the current assignee's avatar when one is set (the generic person icon otherwise), opening a small menu anchored to it.
- The menu lists **Nobody** first, then the workspace's people sorted by name — each row a fixed-width avatar slot (`PersonAvatar`) and an aligned name, with a tick on the current assignee. Choosing a row sets or clears the person and closes the menu; Escape, an outside press, or scrolling closes it without changing anything, returning focus to the button.
- The separate assignee initials chip in the row goes away: the button itself is the read-back.
- The calendar control is untouched: it still opens the native date picker directly.

Out of scope: searching the people list (the workspace's people are few, and the row is not a combobox), and any change to how the drawer's People field picks.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: the entry's person is chosen from an avatar menu in the row, aligned rows with a tick on the current person, replacing the native-select requirement.

## Impact

- `src/components/ItemPanel.tsx` — the person button and menu in the checklist entry row; the overlay select removed.
