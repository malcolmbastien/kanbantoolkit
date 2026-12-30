# Outbound webhooks

A webhook is a signed HTTP request this instance sends when the work changes: a receiver can post
into Slack, start a CI job, or keep a second system in step without polling the API or reading the
database.

A workspace administrator adds an endpoint under **Workspace settings → Webhooks**. The endpoint is a URL, a set
of events and a signing secret. The secret is shown once.

<img src="img/guide/webhooks-admin.webp" alt="Workspace settings → Webhooks: endpoint URL, event checkboxes, the endpoint list with pause, test and delete, and recent deliveries" width="1000">

*Workspace settings → Webhooks: one endpoint, the events it subscribes to, and the delivery log.*

## The events

| Event | When |
| --- | --- |
| `item.created` | A card or initiative is created. |
| `item.moved` | A card moves between columns. |
| `item.blocked` | A card is explicitly blocked. |
| `item.unblocked` | That block is cleared. |
| `item.noted` | A note is added to a card, with the mentions it names. |
| `item.mentioned` | A teammate is newly tagged in a card description; `data.mentions` names the new ids. |
| `item.updated` | A card’s fields are edited; `data.fields` names them, never the words themselves. |
| `initiative.health_changed` | The derived health of an initiative above the changed item changes. |
| `objective.mapped` | A top-level initiative is mapped to an objective. |
| `objective.unmapped` | That mapping is removed. |
| `webhook.test` | The administrator's test delivery. |

An endpoint with **no events selected** receives all of them. `initiative.health_changed` is a
convenience: health is derived.

## The envelope

Every request body is one JSON object:

```json
{
  "id": "0f6a…",
  "type": "item.moved",
  "occurredAt": 1760000000000,
  "workspaceId": "workspace",
  "actorId": "u-riley",
  "data": {
    "itemId": "st-signup-rebuild",
    "title": "Rebuild the signup form",
    "boardId": "b-atlas",
    "fromStage": "inProgress",
    "toStage": "done"
  }
}
```

`data` is small: the ids and the words a receiver needs to fetch the rest from `/api/v1`. The whole
workspace is never sent.

## Verifying a delivery

Headers:

| Header | Meaning |
| --- | --- |
| `X-Kanban-Event` | The event type. |
| `X-Kanban-Delivery` | This attempt's id. |
| `X-Kanban-Timestamp` | Milliseconds since the epoch. |
| `X-Kanban-Signature` | `v1=` followed by the HMAC-SHA256 of `` `${timestamp}.${rawBody}` `` with the endpoint secret. |

Verify against the **raw body**, not a parsed object. In Node:

```js
import { createHmac, timingSafeEqual } from 'node:crypto'

const expected = 'v1=' + createHmac('sha256', secret)
  .update(`${req.headers['x-kanban-timestamp']}.${rawBody}`)
  .digest('hex')
const received = req.headers['x-kanban-signature']
if (received.length !== expected.length || !timingSafeEqual(Buffer.from(received), Buffer.from(expected))) {
  return res.writeHead(401).end()
}
```

Reject a timestamp older than a few minutes if replay matters to the receiver. The instance retries,
so the same delivery id can arrive more than once; make the handler idempotent on `X-Kanban-Delivery`.

## Retries

A `2xx` response counts as delivered. Any other response is retried after one minute, five minutes,
thirty minutes and two hours. That is five attempts in all. After the fifth, the delivery is marked
failed. A `410 Gone` means the receiver has finished with the endpoint, so the endpoint is disabled
and not retried. Every attempt is kept in the delivery log
with its status, try count, answer and error, and a failed one can be retried by hand.

The dispatcher runs outside the request path: a self-hosted instance every fifteen seconds
(`WEBHOOKS=0` turns it off), a Worker from the cron trigger named in `wrangler.jsonc`. **Send due
now** on the admin screen asks for an immediate pass.

## Security

- The secret is 32 random bytes, returned once. A read never carries it again.
- Only a workspace administrator can create, change, pause, test or delete an endpoint.
- **The destination is checked.** A URL must be http or https, carry no credentials, and resolve to
  the public internet: loopback, link-local, private and reserved addresses and private names such
  as `localhost` and `*.internal` are refused when the endpoint is saved and again when a delivery is
  dispatched. Redirects are followed by hand, up to three hops, and each one is checked the same way,
  so a public host cannot redirect the request inward.
- **A local receiver needs an explicit opt-in.** Set `ALLOW_PRIVATE_WEBHOOKS=1` to deliver to a
  receiver on the same machine — development, or an internal relay the operator trusts. It relaxes
  private and loopback destinations, never the scheme or credentials rule, and never metadata,
  link-local (`169.254.0.0/16`, `fe80::/10`), multicast or `0.0.0.0/8`.
- **DNS is resolved and pinned on Node.** The `Node` server resolves the hostname before
  connecting, checks every returned address and pins the socket to the checked address while
  keeping the original name for TLS verification, so a DNS answer cannot change to a private
  address between check and connect. The Cloudflare Worker uses the platform `fetch` and cannot
  pin DNS; on Workers the URL/IP-literal check and redirect rechecking remain, and that limitation
  is documented in [Security](security.md#what-is-not-protected).
- A response body is never read. The connection is cancelled after the status and headers, so a slow
  or hostile receiver cannot stream into the instance.
- The request leaves the instance, so treat webhook access as an administrative power. The destination
  rule narrows where it can go; it does not make an arbitrary receiver trustworthy.
- A receiver that is down, slow or malicious cannot fail the write that caused the event. Delivery
  is a separate, retrying process.

## What it is not

There is no inbound webhook and no chat client. A webhook is an event out; a receiver that wants
people to read it writes that part.

The product's own readers are the **inbox** and the **email digest**, and both read the same
`outbound_events` rather than keeping a second history; a `@` tag in a description reaches them as
`item.mentioned`, the same way a comment mention reaches them as `item.noted`. The inbox carries a
per-watch cursor (`item_watch.since_seq`) over the events on the cards a person watches, plus
events addressed to that person directly through `inbox_targets` — mentions, assignments and
removals — so a notice reaches somebody who does not watch the card. A reader's own events are
omitted from their inbox and unread count, whether watched or addressed to them directly; events
with no actor remain news. The digest is a per-person cursor over the same outbox, computed when it
sends. So a row in the bell and a delivery to a
receiver cannot disagree about what happened. A chat integration is a receiver, not another event
layer.
