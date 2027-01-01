# Proposal

## Why

The product's guides live in the repository docs and public site, outside the workspace a person is
using. A built-in manual makes the instructions for the control in front of someone available where
they already are, in a focused modal that reads like a small wiki.

## What Changes

- Add an in-app **Manual** modal opened from the top bar, the phone More menu, the account menu and
  the command palette.
- Present a two-column window: a grouped, searchable index of every important feature, view and
  element on the left, and the selected page with instructions, notes, screenshot and shortcut
  reference on the right.
- Support `[[page|label]]` links between pages, a Back path, and a bridge to the existing keyboard
  shortcut sheet.
- Lazy-load the manual and its screenshots so no image or manual copy joins the first download.

## Capabilities

### Added Capabilities

- `manual`: the built-in modal wiki.

## Impact

- `src/domain/manual.ts`, `src/components/Manual.tsx`, manual images map, trigger wiring in TopBar,
  PhoneTopBar, AccountMenu, CommandPalette and Overlays, unit and browser tests, docs, `AGENTS.md`
  and `docs/specs.md`.
