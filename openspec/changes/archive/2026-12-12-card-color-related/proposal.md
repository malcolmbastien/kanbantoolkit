# Proposal

## Why

Teams mark a card with a colour of their own and point to other cards that belong with it. An import
from another board tool carries both, and they need somewhere to live first. A dependency is the
wrong home for the second: every reader of dependencies (warnings, health, the timeline) would have
to filter it out.

## What Changes

- A card may carry one colour, six lower-case hex digits. A card face shows it as a narrow strip
  down its left edge.
- A card may list other cards it is related to. The relation reads the same from both cards, and
  removing it removes it from both.
- The card drawer offers eight preset colours and "none", and a "Related" section to add and remove
  related cards. A colour that is not among the presets is shown as it is and kept until changed.
- The server stores both in `items` (migration 54) and drops a colour that is not six hex digits, a
  card's own id and repeats from the related list.

Out of scope: filters or search by colour, and showing related cards on the card face.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a card may carry a colour and related cards.

## Impact

- `migrations/0054_item_color_related.sql`, `server/workspace/{validate,write,read,schema}.ts`, `server/events.ts`
- `src/domain/{types,related}.ts`, `src/store.ts`, `src/components/{Card,CardParts,ItemPanel}.tsx`, `src/lib/colors.ts`
- `docs/data-model-v2.md`
