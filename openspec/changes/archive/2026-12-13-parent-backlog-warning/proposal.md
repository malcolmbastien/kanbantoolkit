# Proposal

## Why

When a committed initiative has a card still in Backlog, the card's drawer repeats the initiative's health sentence from above: "1 backlog — Lakehouse cutover · 1 card below is still in Backlog while this initiative is committed." Read on the card itself, "below" and the count of somebody else's cards are confusing: the reader is the card below.

## What Changes

- On the card, the parent uncommitted warning is stated from the card's perspective: **Still in Backlog** — "This card's initiative is committed, so this card should be too." The initiative's own health reading keeps its downwards wording ("N cards below…"), which is correct where it is written.

Out of scope: any change to which cards raise the warning, its tone, or the initiative-side reading.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `dashboard-health`: a parent warning naming a Backlog card states the commitment mismatch from that card's point of view.

## Impact

- `src/domain/warnings.ts` — `parentWarningRows` rewords the `uncommitted` flag for the card it names.
- `src/domain/warnings.test.ts`, `e2e/dashboard.spec.ts` — the wording is pinned at both levels.
