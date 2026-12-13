# Proposal

## Why

The Tags tab is now the inconsistent one: its new-tag row — colour swatch, icon trigger, name field, Add tag — is always on screen, while the card-type and initiative-kind forms wait behind their buttons. The three vocabularies read as one list of settings, and the odd one out is the one permanently asking to be filled in.

## What Changes

- The new-tag form is hidden until the **New tag** button is pressed, on the Tags tab of Board settings. Opening focuses the name field; creating or cancelling closes the form again. Enter creates, Escape cancels — the same behaviour the **New card type** and **New initiative kind** forms already have.
- Nothing else about tags changes: the row's colour and icon choices, the add gesture, and every list reading are as before.

Out of scope: the template editor's creation rows, which were never part of this pattern.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: the creation-behind-a-button rule now covers the new-tag form on the Tags tab as well.

## Impact

- `src/components/BoardSettings.tsx` — the collapsed new-tag form and its open/cancel state.
