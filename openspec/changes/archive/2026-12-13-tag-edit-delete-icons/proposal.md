# Proposal

## Why

Tags are the only vocabulary in Board settings that does not follow the card-type pattern. A card type reads as a row — dot, icon, name, pencil — and editing swaps it for one deliberate row: colour, icon, name, Save, Cancel. A tag is editable at all times: its swatch, icon trigger and name field sit permanently in the list, so the Tags tab reads as sixty inputs rather than a vocabulary, and a half-typed rename is already saved keystroke by keystroke with no way to take it back. The two vocabularies should read — and edit — as one system.

Two smaller gaps ride along. The curated icon set, chosen for card types, is thin for tags: *security*, *compliance*, *customer-facing* and *tech-debt* are words tags actually carry, and the set has no glyph for most of them beyond the obvious two. And a tag in use cannot be deleted at all: the button is disabled, so retiring a word means first hunting down every card that wears it — even though the honest operation is simply to warn that the tag will be removed from all of them, and do it.

## What Changes

- A tag row displays like a card type's: colour dot, icon (when it carries one), name, how many items wear it, an edit pencil and a delete button. Editing swaps in one row — colour swatches, icon popover, name field, **Save**, **Cancel** — committing all three together or not at all. Until Save, nothing about the tag has changed anywhere.
- Deleting a tag that items still wear is allowed. It asks first, naming the count and saying the tag will be removed from every card that carries it; confirming deletes the definition and strips the tag from all of those items in the same act. A tag nothing wears deletes as before, without the warning.
- The curated icon set grows from sixteen glyphs to forty, shared by card types and tags alike: the same popover, the same validation, more words covered.

Out of scope: icons or edit-rows for initiative kinds, which keep their inline shape; any change to what deleting a card type does; and a bulk "remove tag from selected cards" gesture, which the deletion now makes unnecessary.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: tags are edited through a Save/Cancel row like card types, and an in-use tag can be deleted with a warning that removes it from every card.

## Impact

- `src/domain/typeIcons.ts` — the expanded shared set; `src/components/TypeIcon.tsx` — the new glyphs and the taller popover.
- `src/components/BoardSettings.tsx` — tag display/edit rows mirroring the card-type rows.
- `src/store.ts` — `removeTag` strips the tag from every item instead of refusing while in use.
- `docs/using.md` — the Tags sentence, and the deletion warning where tags are introduced.
