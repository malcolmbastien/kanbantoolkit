# Proposal

## Why

Warning reasons now name the specific item they are about, so a reader seeing
`Waits on “Lakehouse ingest pipeline” — not done yet` expects that title to be a way to open the
item rather than inert text.

## What Changes

- Carry warning references (`id`, `title`) from `attentionSignals`, `initiativeHealth` and
  `parentWarningRows` alongside the reason text.
- Render quoted titles in warning reasons as inline buttons in the item drawer — card warnings,
  expanded initiative warnings and parent warnings — opening the named item through the existing
  item navigation.

Out of scope: changing warning wording, labels or which items a warning counts.
