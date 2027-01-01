# Proposal

## Why

The old hover treatment raised only the top card of an initiative, treating it like a regular
card and ignoring the stacked sheet underneath. The back sheet stayed flat and unshadowed, so the
two layers looked detached on hover.

## What Changes

- Treat a wide initiative hover as one object: the top card keeps the ordinary card hover border
  and shadow, the back sheet fans out slightly below it, takes a shared raised shadow and deepens
  its border.
- Deepen the Compact bottom stack cue on hover.
- Keep locked and inert cards unresponsive to hover and respect reduced-motion transitions.

## Capabilities

### Modified Capabilities

- `board-model`: initiative hover responds through the stack.

## Impact

- `src/components/Card.tsx`, unit and browser tests, docs and `AGENTS.md`.
