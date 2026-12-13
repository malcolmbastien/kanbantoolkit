# Proposal

## Why

A card type is read from its colour and its name alone. Teams coming from other trackers expect a glyph beside the name — a bug beside **Bug**, a book beside **User Story** — so a board can be scanned by shape as well as by hue. The type's name itself is also the moment a reader chooses it, in the drawer's type menu, where the same mark should be waiting.

Two bar controls compound the confusion: **Settings** and **Edit board** sit side by side, read as near-synonyms, and in that order — the settings dialog first, the layout editor second. Nobody can tell from the words which one rearranges lanes and which one holds the board's vocabulary.

## What Changes

- A card type may carry an optional icon, chosen from a curated set, beside its colour. It is a label only: no lifecycle, no columns, no effect on status, rollup, WIP or metrics.
- The icon is picked — and cleared — in **Board settings**, on the **Cards** tab, both when editing a type and when defining a new one. Like the name and colour, the choice is workspace-wide.
- Where the type's name is read, its icon stands beside it in the type's colour: on the card face's type chip at every level of detail, and in the drawer's type menu and button. Absent or unknown, nothing is drawn.
- The built-in **None** type never carries an icon; it cannot be edited, as today.
- The board bar swaps its two controls and renames them: **Edit layout** (split, add and rename lanes and flows) now comes before **Board settings** (title, card types, tags, WIP), in the narrow-window menu as well as the bar. The command palette's action follows the new name. Permissions and targets are unchanged.

Out of scope: icons for initiative kinds or tags, a free-form or uploaded glyph, and any icon on the reserved Initiative type's own card (initiatives are read by their kind, not their type).

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a card type is a label, a colour and an optional icon, shown beside its name; the board bar offers **Edit layout** before **Board settings**.

## Impact

- `src/domain/typeIcons.ts` (new) — the curated keys both runtimes share; `src/domain/types.ts` — `IssueType.icon`.
- `src/components/TypeIcon.tsx` (new) — the key-to-glyph rendering and the selector used in settings.
- `src/components/BoardSettings.tsx` — the selector under **Cards**, for editing and creating types.
- `src/components/Card.tsx`, `src/components/ItemPanel.tsx` — the icon beside the type name.
- `src/store.ts` — `addIssueType` takes the optional icon.
- `server/workspace/*`, `migrations/0053_issue_type_icon.sql` — the icon column, its validation and its read/write path.
- `src/components/TopBar.tsx`, `src/components/CommandPalette.tsx` — the swap and the new names.
- `src/domain/demo.ts` — the demo's Bug and User Story carry their glyphs.
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md` — the new names and the amended type rule.
