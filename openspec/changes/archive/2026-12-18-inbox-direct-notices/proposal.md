# Proposal

## Why

A mention in a comment or a card description emitted an event, but the inbox only read watched
cards, so a mentioned person who did not already watch the card never saw the notice. Being
assigned or removed from a card was only a generic card edit, and a removed person did not hear it
unless they happened to be watching. The events already existed in the shared outbox; what was
missing was an address for the person a notice is *for*.

## What Changes

- The inbox reads watched-item events after the watch began and events addressed directly to the
  reader through `inbox_targets` (migration 61): a mention in a comment or description, an
  assignment and a removal. A direct notice needs no watch, is not duplicated when the reader also
  watches the card, and shares the same read cursor.
- A direct row says what happened to the reader — “Maya mentioned you in a comment on …”, “Maya
  mentioned you in the description of …”, “Maya assigned you to …”, “Maya removed you from …” —
  while a watcher's row keeps the neutral third-person sentence.
- Comment mentions, description tags, assignments on a new card, and assignment changes reach
  their named people through the existing `item.noted`, `item.mentioned`, `item.created` and
  `item.updated` outbox events. Webhooks and the digest keep reading the same events.
- The demo derives the same direct rows from the item history's mention and assignee change
  metadata (`mentionsAdded`, `assigneesAdded`, `assigneesRemoved`), so a static build matches an
  instance.

Out of scope: chat or phone push, per-board subscriptions, email digest changes, and notifying
somebody else's browser in the demo.

## Capabilities

### New Capabilities

- `inbox`: what a person's inbox contains, how watched events and direct notices are addressed and
  read, and how each row describes its event.

## Impact

- `migrations/0061_inbox_targets.sql`, `server/workspace/schema.ts`
- `server/events.ts`, `server/watch.ts`, `server/workspace/schema.ts`
- `src/domain/inbox.ts`, `src/domain/types.ts`, `src/store.ts`, `src/store/workspace.ts`,
  `src/components/InboxBell.tsx`, `src/components/TodayView.tsx`
- Server, domain and store tests, Playwright coverage, `docs/using.md`, `docs/webhooks.md`,
  `README.md`, `AGENTS.md`, `docs/specs.md`
