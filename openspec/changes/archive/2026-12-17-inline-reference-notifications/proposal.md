# Proposal

## Why

A description `@` tag reached My work but not the notification layer the comment mentions use:
webhooks, the inbox and the digest. Search excerpts also resolved references only in the browser,
and the SQL item listing did not know a reference’s current title.

## What Changes

- A newly tagged teammate in a card description emits `item.mentioned` once per new id, with the
  card id, title, board and new mention ids.
- Webhooks can subscribe to `item.mentioned`; the inbox has a sentence for it; the digest lists it
  under “You were mentioned” as a description mention.
- Re-saving the same description, or editing words around the tags, emits no new mention event;
  removing and re-adding a tag emits again.
- The API search and listing read a description’s card references by the target’s current title,
  never by the stored id or stale label.

## Capabilities

### Modified Capabilities

- `board-model`: description tags reach notifications and reference labels are read by the API.

## Impact

- `src/domain/{webhooks,inbox}.ts`, `server/events.ts`, `server/digest.ts`,
  `server/operations/items.ts`
- Server tests, `docs/webhooks.md`, `docs/using.md`
- `openspec/specs/board-model/spec.md`
