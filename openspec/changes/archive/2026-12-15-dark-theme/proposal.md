# Proposal

## Why

The app is drawn in one theme: light. A board is something people keep open for hours, often on a
second screen and often in the evening, and a device set to dark gets a white page in the middle
of it. There is no way to ask for anything else.

## What Changes

- The app is drawn **light** or **dark**. It follows the device unless a person chooses, and the
  choice has three answers: **System**, **Light**, **Dark**.
- The choice is made with one control in the top bar, present on every view, and with three
  commands in the command palette. Below the bar's wide layout the control moves into **More**.
- The choice is this browser's. It survives a reload, follows a change of the device's own setting
  while it is on System, and reaches another open tab. It is not part of the workspace: an export
  does not carry it and resetting the demo does not change it.
- The dark theme is composed, not inverted: the board's ground is the darkest plane, a card and a
  panel sit above it, and a dialog's veil darkens the page behind it. The colours that carry
  meaning — the four stages, a type, a tag, blocked, over the WIP limit, overdue — keep their hue.
- Text keeps the app's contrast floor of 4.5:1 in both themes.

Out of scope: a theme per board or per workspace, a theme stored on the server or on an account,
custom accent colours, a high-contrast theme, and the marketing site and the docs pages, which
stay as they are.

## Capabilities

### New Capabilities

- `appearance`: the theme the app is drawn in, who chooses it, where the choice is kept, and what
  the dark theme must keep readable.

### Modified Capabilities

_None._

## Impact

- New: `src/dark.css`, `src/domain/theme.ts`, `src/lib/theme.ts`, `src/components/ThemeToggle.tsx`.
- `src/index.css`: the tokens `surface`, `ground`, `scrim` and the `solid-*` fills, and the page's
  ground before the script runs.
- `src/main.tsx`, `src/components/TopBar.tsx`, `src/components/CommandPalette.tsx`: the theme is
  started before the first render; the control and the commands.
- `src/lib/colors.ts`: a colour computed in script carries a light answer and a dark one.
- Every component under `src/components/`: `bg-white` → `bg-surface`, a solid fill →
  `bg-solid-*`, a page ground → `bg-ground`, a dialog veil → `bg-scrim/*`. Mechanical, and
  value-identical in the light theme.
- `vite.config.ts`: the test run may read `src/dark.css` as text.
- `e2e/theme.spec.ts`, `src/domain/theme.test.ts`, `src/lib/legibility.test.ts`.
- `docs/using.md`.
- No schema, API, persisted-workspace or server change. `PERSIST_VERSION` is untouched: the
  choice has its own key.
