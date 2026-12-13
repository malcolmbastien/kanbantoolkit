# Design

## Context

Card types edit in place behind a pencil: the display row is read-only, the edit row holds local state (`editName`/`editColor`/`editIcon`) and commits on Save. Tags instead bind their row inputs straight to `updateTag` on every keystroke and swatch pick — there is no draft to cancel, and the icon popover added with tag icons made the row longer still. `removeTag` refuses outright while `itemsCarryingTag > 0`, and the settings button mirrors that refusal as a disabled control with an explanatory title.

## Goals / Non-Goals

**Goals:**

- One editing grammar for both vocabularies: read a list, press the pencil, change colour/icon/name together, Save or Cancel.
- Retiring a word stops being a hunt: one confirmed delete, and every card that wore it stops wearing it.

**Non-Goals:**

- The same treatment for initiative kinds. Kinds edit inline today and are not part of this request; they keep their shape until someone asks otherwise.
- A softer delete (archive the tag, keep it on cards). Deletion here means deletion.

## Decisions

- **The tag edit row copies the type edit row's shape and state pattern**: `editingTagId` plus local name/colour/icon state, `saveTagEdit` committing through one `updateTag`, Escape in the name field cancelling — the same handlers, in the same order, as the type row above it on the neighbouring tab. Display rows show the icon beside the name in the tag's colour, as the chip on the card does.
- **Deletion strips, in the store, in one set.** `removeTag` maps every item carrying the tag to one without it (through `writeItems`, so the writes sync and log like any other item change) and removes the definition from its board in the same `set`. There is no intermediate state a reader can catch: the tag and its wearings go together. The board activity records the tag's name, as a type deletion records its type's.
- **The warning lives at the button, only when it is owed.** A tag in use asks through the shared confirmation — *"It is on N cards. Deleting it removes it from all of them."* — while an unused tag deletes at once, as today. The count in the sentence is `itemsCarryingTag`, the same count the row already displays.
- **The icon set grows in place.** Twenty-four glyphs join the sixteen — grouped by the words teams actually use: data, cloud, launch, people, legal, access, communication, time, commerce, logistics, quality, automation, help. The popover panel grows taller to fit (seven rows at six across); its positioning, Escape and focus behaviour are unchanged. Server validation reads the same domain list, so new keys validate with no server change.
- **Initiative kinds keep their inline rows** — including the one asymmetry this leaves: kinds still commit per keystroke. Noted here so the next reader knows it is deliberate-by-scope, not overlooked.

## Risks / Trade-offs

- A tag rename is no longer live-as-you-type. That is the card-type behaviour being copied, and it buys Cancel — the ability to abandon a half-typed rename — which the inline row could never offer.
- Deleting an in-use tag is destructive across boards the tag is worn on (an item can be placed on several). The warning names the count and the consequence before the act, which is the protection the refusal used to be.
