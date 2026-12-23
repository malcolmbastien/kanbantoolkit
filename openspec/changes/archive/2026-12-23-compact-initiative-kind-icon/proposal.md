# Proposal

## Why

- Initiative kinds gained coloured icons for Full and Summary headers and other surfaces, but
  Compact rows still used the reserved Initiative type edge with no icon. Compact should show a
  kind's coloured icon just as cards show their type icon.

## What Changes

- At Compact, use the initiative's kind colour and optional icon for the tinted left accent slice,
  matching the Full/Summary kind tokens; a kindless initiative draws no accent or icon.
- Use the kind name and icon in the Compact accessible/hover reading of an initiative.
- Keep card type accents and boundary identity accents unchanged.

Out of scope: Full/Summary headers, Mini tiles, kind editing controls and server schema.

## Capabilities

### Modified Capabilities

- `board-model`: Compact initiative rows use the kind accent and kind icon.

## Impact

- `src/components/Card.tsx`, `src/components/Card.test.ts`
- `e2e/settings.spec.ts`, `AGENTS.md`, `docs/reading-a-board.md`
