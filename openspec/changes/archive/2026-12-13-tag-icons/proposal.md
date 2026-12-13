# Proposal

## Why

Card types just gained an optional icon beside their name, and tags — the board's other vocabulary — read in exactly the same places: on the card face, in the drawer's tag field, in the tag picker and the filter. A tag is recognised today by colour and word alone, so *security* and *tech-debt* are two more coloured pills to read. The same curated glyph set that serves card types can serve tags, picked the same way, without inventing a second vocabulary or a second picker.

## What Changes

- A tag may carry an optional icon from the same curated set as card types. It is a label only: nothing derives from it, and a tag with none reads exactly as before.
- The icon is picked — and cleared — in **Board settings**, on the **Tags** tab: a popover trigger beside each tag's colour swatch, and beside the new-tag row's swatch, mirroring the card-type picker exactly.
- Where a tag's name is read beside its colour, its icon stands there in the tag's colour: on the card face's tag chips (where it replaces the generic tag mark), in the drawer's carried-tag chips, in the tag picker's options, in the filter's tag list, and in search results' tag pills.
- The demo's *security* tags carry the shield and *tech-debt* the wrench, so the reading is visible without a settings detour.

Out of scope: icons for initiative kinds, a tag created mid-flow from the drawer's tag field carrying an icon (it is defined there without one, then owned by Board settings like its name and colour), and any derived reading of the icon.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a tag is a name, a colour and an optional icon, shown beside its name wherever the tag is read.

## Impact

- `src/domain/types.ts` — `Tag.icon`; `src/domain/seed.ts` — the demo's seeded glyphs.
- `src/components/BoardSettings.tsx` — the popover trigger in each tag row and the new-tag row.
- `src/components/CardParts.tsx`, `src/components/ItemPanel.tsx`, `src/components/TagInput.tsx`, `src/components/FilterPanel.tsx`, `src/components/BoardSearchView.tsx` — the icon beside the name.
- `src/store.ts` — `addTag` takes the optional icon.
- `server/workspace/*`, `migrations/0054_tag_icon.sql` — the `board_tags.icon` column and its guarded read/write.
- `docs/using.md`, `docs/warnings.md` (tag rows) — the guide names the icon where tags are introduced.
