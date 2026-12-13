# Design

## Context

Tags are a board's own vocabulary (`Board.tags`), stored server-side in `board_tags` and written by both the structure sync (`structure.ts`, the live write) and the workspace import (`write.ts`). The icon vocabulary already exists for card types: `domain/typeIcons.ts` holds the curated keys as pure data both runtimes share, `TypeIcon.tsx` renders them, and `TypeIconSelect` is the swatch-style popover picker. A tag's name is read in five places, each already pairing the name with the tag's colour dot or chip: the card face (`TagChips`, which already draws a generic tag glyph), the drawer's carried chips, the tag picker's options, the filter list, and search-result pills.

## Goals / Non-Goals

**Goals:**

- One icon vocabulary and one picker for both vocabularies — a glyph chosen for a tag is drawn by the same component, validated against the same key list.
- The icon stands beside the name only where the name is already read beside the colour. No new surface gains a tag reading it did not have.

**Non-Goals:**

- Icons for initiative kinds, which are a shortlist read in one menu this change does not touch.
- An icon picked at quick-create time in the drawer. That gesture defines a word mid-thought; Board settings owns the word afterwards, icon included.

## Decisions

- **Same keys, same popover.** `Tag.icon` stores a `typeIcons.ts` key; `TypeIconSelect` — renamed in spirit only, name unchanged — is reused as-is with a tag label. One curated set keeps the server guard identical: only known keys are written, an unknown key is dropped to nothing rather than refusing a board.
- **Migration 0054, required at the door**, following 53: `board_tags.icon` nullable, `REQUIRED_SCHEMA` 54. The client field stays optional, so no `PERSIST_VERSION` bump.
- **On the card face the custom glyph replaces the generic tag mark.** The pill's shape and soft colour already say "tag"; drawing both marks would spend the chip's width twice for one fact. A tag with no icon keeps the generic mark exactly as today.
- **Everywhere else the icon follows the colour dot** it already sits beside, in the tag's own colour — the same pairing the type menu uses.
- **Seed the obvious two.** *security* → shield, *tech-debt* → wrench, carrying the icon as an optional third element of the seed's tag tuples. *customer-facing* stays iconless, so both readings are visible in the demo.

## Risks / Trade-offs

- Tag chips on a card have a three-chip cap already; a glyph makes each chip a few pixels wider. The cap absorbs it.
- A tag icon written by a newer build and read by this one: the column exists (0054), the key is dropped at write if unknown to this build's list, and the renderer draws nothing for an unknown key — the label survives either way.
