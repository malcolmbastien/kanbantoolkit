# The REST API

`/api/v1` is the surface a script may build on. [The API](api.md) is the internal one the client
calls.

## What it promises

Within `v1`:

- **Fields are added, never removed and never retyped.** A client may read the fields documented here
  and rely on them. One exception is on the record: `autoArchiveDays` left `GET /vocabulary` when the
  setting itself did — finished work is filed after a week, always. A document that still sends it is
  not refused; the field is simply not stored.
- **A new field is always optional.** A response may grow; it will not grow a field you must send.
- **A new *required* field in a request is a breaking change**, so it does not happen inside `v1`.
- **`code` in an error body is stable.** Branch on it; never on `message`, which is for a person.
- **A breaking change becomes `v2`.** `v1` keeps running beside it, answering with a `Sunset` header, for
  at least one minor release.

The document at `GET /api/v1/openapi.json` is generated from the table that mounts the routes, and a
test fails when the two disagree. Generate a client from it rather than from this page.

## Getting a credential

A script uses a token, never a session: it has no browser, and a cookie carries no scopes. The tool
acquires the token rather than a person copying it by hand:

```bash
npm run kanbantoolkit -- login --url https://board.example.com
```

It prints a code and a URL, waits while a person approves it in the browser, and writes the secret to
`~/.config/kanbantoolkit/token` with mode `0600`. Then:

```bash
TOKEN=$(npm run --silent kanbantoolkit -- token)
curl -s -H "Authorization: Bearer $TOKEN" https://board.example.com/api/v1/boards
```

Every answer carries the credential's limits back:

| Header | |
| --- | --- |
| `RateLimit-Limit` | requests allowed in the current minute |
| `RateLimit-Remaining` | how many are left |
| `RateLimit-Reset` | seconds until the window renews |

The window is per credential, stored in the database so a restart keeps it, and configured with
`API_RATE_LIMIT` (default 120 a minute).
A spent window is `429`, with `{"error":{"code":"rate_limited"}}` and a `retryAfter` in its details.

### What a token may do

Two ceilings, both read on every request: the token's **scopes** and the owner's **role**. A demotion
tightens every token its holder has, with nothing to revoke.

| Scope | Reaches |
| --- | --- |
| `boards:read` | the boards, and one board's trees and placements |
| `items:read` | cards and initiatives, search |
| `people:read` | names and ids |
| `items:comment` | notes on cards |
| `boards:write` | creating and reshaping boards, within the role |
| `items:write` | creating, changing and moving cards and initiatives |
| `objectives:write` | periods, objectives and key results |
| `workspace:admin` | settings, people, and restoring a workspace file (`POST /workspace`) |

A route that needs a scope your token does not have answers `403 scope_required`, with the scope in
`details.scope`. A route whose *action* your role does not allow answers `403 role_forbidden`.

## The resources

| Route | Scope | What it does |
| --- | --- | --- |
| `GET /me` | `items:read` | who the token speaks for: the person, their role, the token's name and its scopes |
| `GET /boards` | `boards:read` | every board, with its band |
| `GET /boards/{boardId}` | `boards:read` | one board: its cards flows and its initiatives flow, its placements, the items on it |
| `GET /items` | `items:read` | items, filtered by `boardId`, `laneId` (with its subtree), `typeId`, `q`, `updatedSince`, `assignee` (an id or `me`), `unassigned`, `blocked`, `dueBefore` and `stage` |
| `GET /items/{itemId}` | `items:read` | one item, with its parent, placements, rollup, history, `dependsOn` and `blocks` |
| `GET /activity` | `items:read` | the event stream — what changed, when and by whom — oldest first, with `since`, `until`, `type` and `itemId` |
| `GET /attention` | `items:read` | work that needs a look — the board’s own signals — scoped to every board, one board, or one person |
| `GET /rituals/wip-standup` | `items:read` | ageing in-flight cards per team board and In Progress cell, oldest first, with days in stage, blocked/waiting work and WIP limits; optional `boardId` |
| `GET /rituals/queue-bottlenecks` | `items:read` | queue cells per team board with count, oldest/average age, blocked/waiting/unowned and governing WIP limit, plus stacked program totals; optional `boardId` (active team board) |
| `GET /rituals/okr-summary` | `boards:read` | objectives per period with completeness, health, key results, mapped initiatives and coverage gaps; optional `periodId` |
| `POST /items` | `items:write` | create a card or an initiative and place it |
| `PATCH /items/{itemId}` | `items:write` | change its fields, or block and unblock it; `baseRev` is required |
| `POST /items/{itemId}/dependencies` | `items:write` | make it wait on another item; the domain refuses a self-link, a parent or descendant, and a loop |
| `DELETE /items/{itemId}/dependencies/{dependsOnId}` | `items:write` | remove the link |
| `GET /items/{itemId}/attachments` | `items:read` | the files on the item, oldest first, one cursor page at a time (`limit`, `cursor`): `{ data, nextCursor, total, totalSize }` with `id`, `itemId`, `fileName`, `contentType`, `size`, `sha256`, `createdAt` and `createdById` |
| `POST /items/{itemId}/attachments` | `items:write` | put a file on the item, as `multipart/form-data` with the field `file`, and optionally `id`, `createdAt` and `sha256` |
| `POST /boards/{boardId}/items/{itemId}/move` | `items:write` | move it into a cell, at a position |
| `POST /boards/{boardId}/items/{itemId}/promote` | `items:write` | turn one card into an initiative: the same item, moved to the initiatives section of its stage |
| `GET /objectives` | `boards:read` | objectives with their completeness and key results, one cursor page at a time (`limit`, `cursor`); `{ data, nextCursor }` |
| `POST /objectives/{objectiveId}/initiatives/{itemId}` | `items:write` | map a top-level initiative to an objective; one objective per initiative, so this moves it |
| `DELETE /objectives/{objectiveId}/initiatives/{itemId}` | `items:write` | unmap it |
| `GET /vocabulary` | `boards:read` | issue types, board templates, board categories, board labels, objectives and key results, with `rev` |
| `PUT /vocabulary` | `boards:read`, then per list | replace the whole vocabulary; requires `rev`, and a list the token's scopes or the role do not allow refuses the document |
| `GET /people` | `people:read` | names and ids, so an assignment names a person, one cursor page at a time (`limit`, `cursor`); `{ data, nextCursor }` |
| `GET /search?q=` | `items:read` | the app's own search over titles, descriptions and notes, not a query language; each result carries the clipped matching line |
| `GET /workspace` | `boards:read` | the workspace file, for a backup |
| `POST /workspace` | `workspace:admin` | restore a file into an empty instance |

`assignee=me` turns "my work" into one call: `GET /me` gives the person id the token acts as, and
the filter takes either that id or the word `me`. `stage` accepts one or more of `ideas`, `explore`, `readyToCommit`, `committed`, `inProgress` and
`done` (legacy `backlog` and `notStarted` still read), comma-separated; a cell inherits its
column's stage.
`dueBefore` takes `YYYY-MM-DD` and
leaves out items with no due date.

**Attention** is a reading, not a stored flag: `GET /attention` answers the same signals the dashboard
shows — Blocked, Waiting on, Overdue, Due soon, Late sub-task, Late start, Stale and Unowned — derived from the card,
its cell, its links and its dates. The **scope is part of the question**:

- no `boardId` reads every board on the instance;
- `boardId=…` reads that board;
- `assignee=me` (or a person id) narrows to that person's work.

`counts` always describes the scope, including when `signal=blocked` narrows the rows to one tile. A
card placed on more than one board is one row carrying the signals every board raises, with the board
it was read from named. The rows are ordered the dashboard orders them — loudest first, then priority
and age — and `limit`/`cursor` page that order.

`blocked` is written through `PATCH /items/{itemId}`: `{ "baseRev": 3, "blocked": true, "blockedReason": "Waiting on legal" }`.
A block is its own act, not a field edit — its own history entry and its own `item.blocked` event —
and `blocked: false` clears it. A `blockedReason` without `blocked` is refused rather than ignored.

A **dependency** says one item waits on another: `POST /items/{id}/dependencies` with
`{ "dependsOn": "i-…", "reason": "Ships with it" }`. It runs **across** the decomposition, never along
it — the same rule the picker and the drop preview read (`canDepend`), so a self-link, a link to a
parent or descendant, any link touching a discovery option, and any link that would close a loop are
refused rather than half-applied. A discovery option also has no parent until it is committed. The
dependent item's history records the link and its revision moves; `GET /items/{id}` answers both
directions as `dependsOn` (what it waits for) and `blocks` (what waits on it). Adding a link twice is
the same link, not a second one.

An **attachment** is a file on an item, kept in the instance's S3-compatible bucket. Its upload is
`multipart/form-data`, not JSON: the field `file` carries the file (at most 25 MB, `413` above that),
its name is kept as given (at most 255 characters), and a file sent without a type is stored as
`application/octet-stream`. Three optional fields make an import repeatable: `id` (letters, digits,
`.`, `_` and `-`, at most 100), `createdAt` in epoch milliseconds, and `sha256`, the hex digest of the
file. A new file answers `201`. An `id` that is already this item's answers `200` with the stored
record and uploads nothing, when the request sends no `sha256` or the stored one. A different
`sha256` under that `id` means the file has changed: `409 checksum_conflict`, and nothing is stored
or changed. An `id` used by another item is `409 conflict`. A `sha256` that does not match the bytes
is `422 checksum_mismatch`, and nothing is stored. An instance without a bucket answers
`503 not_configured`. The file's bytes are not part of v1: the app downloads them through a
five-minute signed address.

A note is an item-log entry of kind `noted`. It may carry `mentions`, a list of user ids beside the
note text; a mention is part of the note, not a thread, and the typed `@Name` stays in `note`.

The board design is written through `PUT /api/workspace/structure`, which belongs to the app, so it
is not part of v1. A board's shape is read here through
`GET /boards/{boardId}`. The workspace's words are here too: `GET` and `PUT /vocabulary` use the same
document, revision and per-list rules as the app.

A board's lane trees are **flows**: one **initiatives** flow and one or more **cards** flows.
`GET /boards/{boardId}` returns both views. `workflows.cards` is the board's **first** cards flow, and
`workflows.initiatives` is the initiatives flow. `flows` lists every flow with
its `id`, `name`, `kind`, `order` and `lanes`. An item is a card or an initiative; its `typeId` is what
makes it one, not a different resource.

There is no `size` field. The board counts issues, not points, and progress is the number finished over
the number below.

`createdById` is the person who made the item. The server records it from the session and returns it
on every item; a body that sends or changes it is refused with `422 invalid` and the field name,
rather than silently dropped.

`externalLabel` and `externalUrl` are the card's reference elsewhere — a ticket, a design, a page.
The URL must be `http` or `https`; anything else is refused, and an empty URL clears the label with
it. The app never fetches the address. `add_note` through MCP writes a note without taking a
revision; the history names the
token it came through.

`targetStartDate`, `targetEndDate` and `dueDate` take a real `YYYY-MM-DD` day or `null` to clear.
When both target dates are present, target start must be on or before target end; a malformed day or
a reversed window answers `422 invalid` and changes nothing. A due date does not have to fall
inside the target window — a promise before the plan is a warning, not a refusal.

An initiative is placed in the initiatives flow, and a card in a cards cell, in any of the board's cards
flows. Moving between cards flows is a move. A route that tries to cross the two kinds answers
`422 wrong_workflow`.

## Lean ritual readings

Three derived readings shape the recurring rituals without adding stored rules. They answer the
same domain computations as the board — stage clocks, WIP limits, queue ages and objective
rollups — and are also offered as MCP tools and prompts (see [mcp.md](mcp.md#ready-made-lean-rituals)).

```bash
# Ageing WIP before standup, or narrow to one team board:
curl -s -H "Authorization: Bearer $TOKEN" "$API/rituals/wip-standup"
curl -s -H "Authorization: Bearer $TOKEN" "$API/rituals/wip-standup?boardId=b-atlas"

# Queue bottlenecks and stacked program totals:
curl -s -H "Authorization: Bearer $TOKEN" "$API/rituals/queue-bottlenecks"

# Weekly OKR roll-up, optionally for one period:
curl -s -H "Authorization: Bearer $TOKEN" "$API/rituals/okr-summary?periodId=p-fy26-q4"
```

- **`/rituals/wip-standup`** returns `totals` (in-flight, over-limit columns, blocked, waiting,
  unowned, oldest age), `limits` (delivery WIP limits with count, at-limit and over-limit), and
  `boards` → `flows` → `columns` → `cards`, oldest first with days in stage and `waitingOn`.
  Optional `boardId` narrows to one team board; an unknown board is `404`.
- **`/rituals/queue-bottlenecks`** returns `totals`, `boards` → `queues` with count, oldest and
  average `inCellDays`, blocked/waiting/unowned counts and nearest WIP limit, and `stacks` for each
  active program linking team boards. Optional `boardId` narrows to one active team board; another
  board is `422`. A legacy `backlog` lane reads as discovery/active by the domain's default kind
  rule, as on the board.
- **`/rituals/okr-summary`** returns `periods` → `objectives` with completeness (null for an
  unserved objective), health flags and causes, key results as statements and mapped initiatives,
  plus `gaps.unservedObjectives` and `gaps.unmappedInitiatives`. Optional `periodId` narrows to one
  period; an unknown period is `404`. No typed score, grade or invented target is returned.

Each reading records nothing and writes nothing. Writing after a ritual uses the existing item,
move, note and objective-mapping routes under the same scope, role, WIP, exit-criteria, lease and
audit rules.

## Conventions

**Pagination.** `?limit=` (default 50, max 200) and `?cursor=`. The answer is `{ data, nextCursor }`;
`nextCursor` is `null` on the last page. The cursor is opaque — send it back, do not parse it.

**Incremental reads.** `?updatedSince=<ISO timestamp>` returns only items whose content changed after
that moment. Note the time *before* your read, then ask again with it. For *what happened* rather than
*what is now*, use `GET /activity?since=`: it reads the same event record webhooks are delivered from,
oldest first, and `since` takes an ISO timestamp or epoch milliseconds.

**A card somebody has open.** Opening a card in the app takes its lease, and content or relationship
writes are refused with `423 locked` while it stands, with `details.holder` naming the person. A move
is arrangement and is still allowed. Read the card before writing; the refusal is a different
sentence from a stale revision's `409`.

**Revisions.** A `PATCH` carries `baseRev`: the revision you read. If the item has moved past it the
answer is `409 stale`, and `details.item` is the current item. A move does not need one, but it may
carry one and be refused the same way.

**Idempotency.** `Idempotency-Key: <your key>` on `POST /items` and `PATCH /items/{id}` makes a retry
safe: the key names the change, and a replay answers with what the change wrote instead of writing it
twice. The key is bound to a canonical fingerprint of the request: the same body and operation replay
the stored result, while a different payload or operation under that key is refused with
`409 idempotency_conflict` and changes nothing. It lives in the same table the app's own queue uses,
and is pruned after a day.

**One error body.** Every refusal:

```json
{ "error": { "code": "wip_blocked", "message": "Done is at its limit of 5.", "details": { "laneId": "l-done", "limit": 5 } } }
```

| Status | `code` | When |
| --- | --- | --- |
| `401` | `token_required` | no `Authorization: Bearer` — a session cookie is not accepted here |
| `401` | `invalid_token` | revoked, expired, or never a token |
| `403` | `scope_required` | the token does not carry the scope; `details.scope` says which |
| `403` | `role_forbidden` | the owner's role does not allow the action |
| `404` | `not_found` | no such board, item or cell |
| `409` | `stale` | the revision moved; `details.item` is the truth |
| `409` | `idempotency_conflict` | this key already claimed a different request |
| `409` | `not_empty` | an import into a workspace that already has boards |
| `422` | `exit_criteria_open` | a forward move out of the card's current cell has unticked exit criteria; `details` names the cell and `remaining` |
| `422` | `wip_blocked` | the lane's policy is `block` and it is at its limit |
| `422` | `reason_required` | the lane's policy is `justify`; send `reason` |
| `422` | `section_fixed` | an initiative's section is derived from its work; the move would cross one |
| `422` | `parent_invalid` | a parent must be an initiative, nothing is its own ancestor, and a discovery option has no parent until committed |
| `422` | `invalid` | a field this route will not take |
| `429` | `rate_limited` | the minute is spent; `details.retryAfter` |

**What a move refuses.** A card cannot move forward out of a cell while any of that cell's exit
criteria is unticked: the answer is `exit_criteria_open` with details `{ laneId, laneName, remaining }`,
and it is checked before the WIP policy so a reason cannot waive it. Moving backwards to an earlier
stage is allowed. The WIP policy is the board's, not the
API's: `visualize` lets it through, `justify` answers `reason_required` until a reason is given, and
`block` refuses. A move into another workflow, or an initiative across a section, is refused in the
same words the app uses: the same function (`src/domain/move.ts`) decides.

**What a promotion refuses.** A card becomes an initiative only where the board has an initiatives
cell for its stage; an item that is already an initiative, a filed-away card, a portfolio board, and
a card that is not placed in a cards flow on that board are all refused (`422 invalid`, with the
reason). The item keeps its id and history; the type it gives up is recorded in its history, and the
conversion is one card at a time.

**The trail.** Every write answers as the token's owner and is recorded as `api.write`, naming the
operation, the item and the token. A script cannot write without a trail, and cannot write as somebody
else: a token belongs to one account, and its scopes are that account's to give.

## A worked script

Move every card on one board into the board's first Committed cell, one at a time, and print what
happened to each.

```bash
TOKEN=$(npm run --silent kanbantoolkit -- token)
API=https://board.example.com/api/v1

BOARD=$1 # e.g. "Team Atlas"
BOARD_ID=$(curl -s -H "Authorization: Bearer $TOKEN" "$API/boards" |
  jq -r --arg name "$BOARD" '.data[] | select(.name == $name) | .id')

# Every cards flow, by name — `workflows.cards` is only the first one.
TARGET=$(curl -s -H "Authorization: Bearer $TOKEN" "$API/boards/$BOARD_ID" |
  jq -r '[.flows[] | select(.kind == "cards") | .lanes[]
          | select(.stage == "committed") | .id][0]')

curl -s -H "Authorization: Bearer $TOKEN" "$API/items?boardId=$BOARD_ID&includeArchived=false" |
  jq -r '.data[] | select(.laneId != null) | .id' |
  while read -r id; do
    curl -s -X POST -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
      -d "{\"laneId\":\"$TARGET\"}" "$API/boards/$BOARD_ID/items/$id/move" |
      jq -c '{id: .item.id, lane: .placement.laneId, refused: .error.code}'
  done
```

The same kind of work in Node. This script files one card per line of an input file, and it reports a
refused request rather than stopping:

```js
const api = 'https://board.example.com/api/v1'
const token = process.env.KANBANTOOLKIT_TOKEN
const call = (path, init = {}) =>
  fetch(api + path, { ...init, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...init.headers } })

const boards = await (await call('/boards')).json()
const board = boards.data.find((b) => b.name === 'Team Atlas')

for (const line of (await import('node:fs')).readFileSync('titles.txt', 'utf8').split('\n').filter(Boolean)) {
  const answer = await call('/items', {
    method: 'POST',
    // The key names the change: a retry after a timeout files one card, not two.
    headers: { 'idempotency-key': `file-${line}` },
    body: JSON.stringify({ boardId: board.id, title: line, typeId: 't-story' }),
  })
  const body = await answer.json()
  if (!answer.ok) {
    console.error(line, '—', body.error.code, body.error.message)
    continue
  }
  console.log('filed', body.item.id, body.item.title)
}
```

There is no bulk endpoint: a batch of twenty cards is twenty calls, each with its own trail entry.

## The other door

An agent can reach the same acts through **MCP**, over `POST /mcp` or through the stdio bridge, with a
token like the one above. The tools are named after the acts (`create_item`, `move_item`,
`set_parent`) and call the same operations this page describes, so a WIP limit refuses an agent in the
same words. See [the MCP server](mcp.md).

## What is not here

- **A query language.** Search is the app's search.
- **Unscoped tokens.** A token with no scopes reaches nothing; there is no "all" spelling.
- **An unauthenticated mode.** The document is public; everything else needs a credential.
