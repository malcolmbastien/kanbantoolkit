# Proposal

## Why

The wide top bar mixes three scopes — the board switcher, the board's views, and the board's own
actions — with global tools. The rows ran out of room, so **Card** and **Initiative** lost their
labels and shrank to icons even on an ordinary desktop, while the board's secondary bar carried
only its reading controls and left space unused.

## What Changes

- Move **New card**, **New initiative**, **Edit layout** and **Board settings** out of the wide top
  bar into the board's secondary bar, beside Detail, Connections, Archive done, Activity and
  Filters. Keep **Save** and **Cancel** in the secondary bar while Edit layout is open.
- The create buttons keep their visible words, and their workflow chooser still makes a card in
  the chosen cards flow. Permissions and disabled states are unchanged.
- The wide top bar keeps the board switcher, the views, the inbox, workspace search, keyboard
  shortcuts, appearance and the account. Appearance now follows Keyboard shortcuts among the
  top-bar actions instead of Board settings.
- The short-wide handheld secondary row carries the same board actions. The phone layout stays as
  it was: its top bar still offers New and More, including Board settings and Edit board.

## Capabilities

### Modified Capabilities

- `board-model`: board-scoped create and design actions live in the board's secondary bar.
- `appearance`: the wide top bar's appearance control sits with the top-bar actions, not the
  secondary bar.

## Impact

- `src/components/BoardActions.tsx`, `src/components/BoardView.tsx`, `src/components/TopBar.tsx`,
  `src/App.tsx`
- `e2e/topbar.spec.ts`, `e2e/theme.spec.ts`, and affected board-action specs
- `docs/using.md`, `docs/reading-a-board.md`, regenerated docs screenshots, `AGENTS.md`
