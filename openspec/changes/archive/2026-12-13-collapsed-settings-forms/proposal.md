# Proposal

## Why

Board settings' Cards tab always shows two creation forms — a colour swatch, a name field and an add button for a new card type, and the same again for a new initiative kind — whether or not anyone is about to create anything. Two permanently-open inputs compete with the lists they append to, and the type form just gained a permanently-open icon row beside them. The lists are what a reader opens the tab to check; creation is the occasional act, and it can wait behind its button.

## What Changes

- The new-card-type and new-initiative-kind forms are hidden until their buttons — **New card type** and **New initiative kind** — are pressed. Opening focuses the name field; creating or cancelling closes the form again. Enter creates, Escape cancels, as the fields already behave.
- A card type's icon is chosen from a popover like the colour swatches: a trigger showing the current glyph (or its absence) opens a fixed panel offering **No icon** and the curated glyphs, closing on a choice, on an outside press, or on Escape — which leaves the settings dialog itself open, as the colour panel's does.
- Nothing else in the tab changes: editing a type keeps its inline row, now one line again — colour, icon, name, Save, Cancel — and every save, refusal and list reading is as before.

Out of scope: the Tags tab's always-visible new-tag row, the template editor's creation rows, and any change to what a type or kind is.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: the Cards tab's creation forms wait behind their buttons, and the type icon is picked from a swatch-style popover.

## Impact

- `src/components/BoardSettings.tsx` — the two collapsed forms and their open/cancel state.
- `src/components/TypeIcon.tsx` — `TypeIconSelect` becomes the popover trigger and panel.
- `docs/using.md` — one clause, where the tab is introduced.
