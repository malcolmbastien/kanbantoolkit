# Proposal

## Why

In the card drawer, clicking a tag chip anywhere other than its remove button removes a tag. The
People and Tags fields are wrapped in a `<label>` that contains several buttons; the browser's
label forwarding sends a click on the chip's non-interactive words or colour to the first button
inside the field, which is the first chip's remove control. A mis-click on a chip can therefore
silently clear the wrong entry.

## What Changes

- Render the drawer's Tags and People fields as plain groups rather than click-forwarding labels.
- Removing a tag or a person happens only when that chip's own remove control is pressed.
- Keep the existing remove controls and their accessible names, touch hit areas and histories.

Out of scope: filter chips, card-face tags and every other drawer field stay as they are.

## Capabilities

### Modified Capabilities

- `board-model`: the card drawer's tag and people chips are removed only by their remove controls.

## Impact

- `src/components/ItemHierarchySections.tsx`, `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `AGENTS.md`, `docs/using.md`
