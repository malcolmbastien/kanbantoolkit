# Proposal

## Why

Three small design-fit changes: removing an empty lane or cell in Edit layout asked for a
confirmation even though the edit itself is reversible by Cancel; waiting columns read Active by
default unless every board marked them Queue; and exit criteria typed on a parent lane such as In
Progress disappeared from its Dev and Test child cells because criteria were read from the leaf
only.

## What Changes

- Pressing **Remove lane** in Edit layout removes a removable lane or cell at once, with no
  confirmation dialog. A cards lane holding cards keeps its disabled control.
- An unmarked cards-flow lane takes its stage default: **Queue** in Backlog and Not Started,
  **Active** in In Progress and Done. Explicit marks and ancestor marks still win; the lane
  settings select shows the effective kind, and the initiatives flow still carries none.
- A lane's effective exit criteria are its own plus every ancestor's, root first. Child cells
  inherit parent criteria on cards, in drawers, in the info tooltip, in the drag preview and in
  the move gate; editing a parent updates its descendants without copying.

Out of scope: changing card movement rules, stored workspace shape, or template criteria (which
remain absent).

## Capabilities

### Modified Capabilities

- `board-model`: immediate lane removal, stage-default lane kinds, and inherited exit criteria.

## Impact

- `src/components/board/LaneBox.tsx`, `src/components/BoardCanvas.tsx`,
  `src/components/BoardSummary.tsx`, `src/components/LaneSettings.tsx`,
  `src/components/TemplateEditor.tsx`, `src/components/ItemPanel.tsx`
- `src/domain/{lanes,template,exitCriteria,move,types}.ts`, `src/store.ts`
- Tests across domain, store and Playwright
- `AGENTS.md`, `docs/{using,data-model-v2,metrics,reading-a-board,warnings}.md`,
  `openspec/specs/board-model/spec.md`
