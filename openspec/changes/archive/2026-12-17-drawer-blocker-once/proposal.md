# Proposal

## Why

A blocked item repeated itself in the side drawer: a red action in the header, a separate rose box
with the blocker reason, and then a **Blocked** row with the same reason under **N warnings**. The
reader saw the same state three times and had to work out which was authoritative.

## What Changes

- A blocked item shows one **Blocked** callout under its title, staying in the header on every tab:
  ban mark, **Blocked**, the recorded reason when present, and **Unblock** when editable.
- The top-right action becomes **Mark blocked** only when the item is not blocked; the separate
  reason box before the title and the solid red Unblock pill are gone.
- The warning summary counts and lists only the remaining warnings; it never repeats **Blocked**.
  Warning rows and reason wording for everything else stay unchanged.

## Capabilities

### Modified Capabilities

- `card-alerts`: a blocked item states itself once in the drawer callout and is left out of the
  warning count.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`, `e2e/detail.spec.ts`, `e2e/cross-browser.spec.ts`
- `docs/warnings.md`, `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
- `openspec/specs/card-alerts/spec.md`
