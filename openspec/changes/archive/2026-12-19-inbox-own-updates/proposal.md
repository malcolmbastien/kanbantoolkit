# Proposal

## Why

The inbox currently reports every watched change and every direct notice addressed to a person,
including the actions that person just performed themselves. A person knows what they just did;
an unread dot after moving a card or mentioning themselves is noise, and the inbox should be about
what happened to their work.

## What Changes

- A reader's own changes are omitted from their inbox rows and from their unread count, whether
  the change is on a watched item or an event addressed directly to them (mention, assignment or
  removal). Events with no actor remain visible, and other readers continue to see the change.
- The server filters its inbox query and unread count by actor; the browser-only demo applies the
  same rule from the history entry's author.

Out of scope: email digest membership, webhooks, and hiding a person's activity from other
readers.

## Capabilities

### Modified Capabilities

- `inbox`: the inbox omits events whose actor is the reader.

## Impact

- `server/watch.ts`, `server/events.ts` comments, `src/domain/inbox.ts`
- `server/watch.test.ts`, `src/domain/inbox.test.ts`, `src/store.test.ts`, `e2e/inbox.spec.ts`
- `docs/using.md`, `docs/webhooks.md`, `docs/data-model-v2.md`, `docs/specs.md`, `AGENTS.md`
