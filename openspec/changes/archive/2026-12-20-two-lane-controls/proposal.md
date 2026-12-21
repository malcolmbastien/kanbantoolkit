# Proposal

## Why

An editable lane header in Edit layout carries up to eight small icon-only buttons: move in two
directions, split into columns or rows, insert a sibling, duplicate, and open its properties. The
row is hard to scan, and the structural actions and the lane's own fields are mixed behind glyphs.

## What Changes

- Every editable lane header — cards flow, initiatives flow and template editor — carries exactly
  two edit controls: **Column properties** and **Layout options**.
- **Column properties** keeps the lane's own settings popover: name, WIP limit (where offered),
  kind (where offered), policy and exit criteria (where offered).
- **Layout options** opens an anchored menu of the lane's structural actions: split this cell into
  columns or rows, add a column or row to a split, flip columns ↔ rows, move, insert a sibling
  after, duplicate, and remove.
- **Remove lane** moves from the properties popover into the Layout options menu, where the other
  structural actions live. Its immediate removal and empty-lane rule are unchanged.
- Wording and availability of a lane's structural actions follow the same rules as before: a
  typed top-level column offers no move, insert, duplicate or remove; sibling actions name a
  column or row from the parent's arrangement; a cards lane holding cards keeps Remove lane
  disabled with its reason.
- The cards flow, initiatives flow and template editor use one shared control component.

Out of scope: drag and drop, inline title renaming, WIP/reporting rules, and the set of actions a
lane supports.

## Capabilities

### Modified Capabilities

- `board-model`: Edit layout presents two lane controls, with properties and layout actions kept
  separate, and Remove lane lives in the layout menu.

## Impact

- `src/components/LaneCtl.tsx`, `src/components/LaneSettings.tsx`
- `src/components/board/LaneBox.tsx`, `src/components/BoardSummary.tsx`,
  `src/components/TemplateEditor.tsx`
- `e2e/design.spec.ts`, `e2e/wip.spec.ts`, `e2e/exit-criteria.spec.ts`,
  `e2e/workspace.spec.ts`
- `docs/using.md`, `AGENTS.md`
