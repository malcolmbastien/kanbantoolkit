# Connecting an agent (MCP)

Kanban Toolkit speaks [Model Context Protocol](https://modelcontextprotocol.io), so an agent can read and
write your board on your behalf. The tools are named after things a person does on the board, they
call the same operations as [`/api/v1`](rest-api.md), and the same domain rules decide them. A move an
agent makes is a move: a WIP limit can refuse it, it is recorded in the item's history and the
Board Activity stream, and both name the token beside the person. The audit log keeps a token write
as an `api.write` row naming the operation and token. History and activity entries also carry the
person's photo and a small mark for the provider the token was named after.

This page is for someone who runs an instance and wants an agent to work on it. The project's
contributor rules are in [`AGENTS.md`](../AGENTS.md).

## Before you start

- A running instance you can reach, for example `https://board.example.com` or `http://localhost:8787`.
- An account that is a member of that instance. An agent acts with its owner's role and can never go
  past it.
- An MCP-capable agent, configured with one of the two transports below.

## Choose a transport

| Transport | Use it when | Needs |
| --- | --- | --- |
| **Streamable HTTP** | the agent can make HTTP requests, or runs somewhere other than your machine | the instance URL and a token |
| **stdio** | the agent runs on your machine and starts local processes | a checkout of this repository, with `npm ci` run once, and a token |

Both serve the same tool list and enforce the same rules. A revoked token stops working on its next
request under either transport.

**Docker installs use Streamable HTTP.** The container runs the server only. The stdio bridge is not
in the image.

## Get a token

A token is a secret that identifies you to the instance.

**From the app.** Sign in, open **Profile → Developer → Connect an agent**, choose a name, and choose whether the
agent may write. The app shows the configuration with the secret in it, once.

- Read-only mints `boards:read`, `items:read`, `people:read` and `items:comment`.
- Read and write adds `items:write` and `objectives:write`.

**From a terminal**, using the CLI in a checkout of this repository:

```bash
npm run kanbantoolkit -- login --url https://board.example.com
```

The command prints a short code and waits. Approve the code in the browser you are signed in to, and
the CLI stores the secret in `~/.config/kanbantoolkit/token` with permissions `600`.

By default the CLI asks for `boards:read` and `items:read` only, and the token lasts the instance's
default (90 days). Add what the agent needs:

```bash
npm run kanbantoolkit -- login --url https://board.example.com \
  --scopes boards:read,items:read,items:write --days 30
```

| Scope | What it allows |
| --- | --- |
| `boards:read` | list boards, read a board, read objectives and the workspace summary |
| `items:read` | search and read items |
| `items:write` | create, update and move items, and set parents |
| `people:read` | list people, so an assignee is a real person |
| `items:comment` | add a note to an item — the one write that changes no field, so a read-only agent granted it can report back |

Mint the token read-only unless the agent needs to change the board. Grant `boards:write` only if you
have a reason: no MCP tool uses it.

A token is a secret. Anyone holding it can act as you, within its scopes. Revoke it from the app if it
leaks.

## Configure the agent

### Over HTTP

Use this for Docker installs, and for any instance the agent reaches over the network.

```json
{
  "mcpServers": {
    "kanbantoolkit": {
      "type": "http",
      "url": "https://board.example.com/mcp",
      "headers": { "Authorization": "Bearer ktk_…" }
    }
  }
}
```

Replace `ktk_…` with your token and the URL with your instance's address. The connection is
stateless: the agent or the server can restart without losing anything. A plain `GET /mcp` returns
`405` and says that this server does not stream to the client.

### On your machine (stdio)

Use this when the agent should start the bridge itself. You need a checkout of this repository, with
dependencies installed once:

```bash
git clone <repository-url> kanbantoolkit
cd kanbantoolkit && npm ci
```

Then point the agent at the checkout:

```json
{
  "mcpServers": {
    "kanbantoolkit": {
      "command": "npm",
      "args": ["--prefix", "/home/you/kanbantoolkit", "run", "--silent", "mcp"],
      "env": {
        "KANBANTOOLKIT_URL": "https://board.example.com",
        "KANBANTOOLKIT_TOKEN_FILE": "/home/you/.config/kanbantoolkit/token"
      }
    }
  }
}
```

- Replace `/home/you/kanbantoolkit` with the path to your checkout.
- `--silent` keeps npm's own messages off the protocol channel.
- `KANBANTOOLKIT_TOKEN` can replace the token file, but the file is better. A config you share does not
  then carry a secret.
- If `KANBANTOOLKIT_URL` is unset, the bridge uses `http://localhost:8787`.

The bridge is a relay: it forwards each message to your instance.

## Your first session

A reasonable order for an agent:

1. `whoami`: whose token this is. "My work", "my review" and "mine" all need the person's id.
2. `list_boards`: which boards exist, and whether each one is archived or read-only.
3. `workspace_summary`: counts and the columns of your team board.
4. `get_board`: one board, its columns and cells, and the items on it. The `laneId` values you need to
   move a card come from here. `get_vocabulary` has the issue types a new item can wear.
5. `list_items` or `search_items`: find the work. `list_items` filters by board, lane, type, person,
   block, due date, stage and the time it last changed; `search_items` finds a title by its words.
6. `get_item`: one item, with its `rev`.
7. `update_item`, `block_item` or `move_item`: make the change, passing the `rev` from step 6 as
   `baseRev`. A move and a note take no revision — an append cannot be stale.
8. `add_note`: say what you did or what you need.

For "what changed since yesterday", call `list_activity` with `since` — it is the same event record the
webhooks read.

## Questions this answers

| Question | Calls |
| --- | --- |
| "What is on my plate?" | `whoami`, then `list_items` with `assignee: "me"` and the stages that mean open |
| "What did I finish this week?" | `list_items` with `assignee: "me"`, `stage: "done"`, `updatedSince` |
| "What blockers appeared since yesterday?" | `list_activity` with `since` and `type: "item.blocked"`, or `list_items` with `blocked: true` and `updatedSince` |
| "What needs attention?" | `list_attention` — every board, or one `boardId`; `assignee: "me"` for your own |
| "What is overdue?" | `list_items` with `dueBefore` (today) and the open stages, or `list_attention` with `signal: "overdue"` |
| "What has nobody picked up?" | `list_items` with `unassigned: true` |
| "How is the objective doing?" | `list_objectives`, then `get_item`/`get_board` for the initiatives serving it |
| "Put this card under that objective" | `map_initiative` (one objective per initiative, so this moves it) |
| "Block this card until legal answers" | `block_item` with `baseRev` and the reason; `unblock_item` clears it |
| "Move it to Done" | `get_board` for the cell, then `move_item`; a WIP policy may refuse it |
| "What is this waiting on, and what waits on it?" | `get_item` — `dependsOn` and `blocks` |
| "Make this wait on that" | `add_dependency`; `remove_dependency` takes it away |

## Ready-made Lean rituals

Three MCP prompts package the daily and weekly rituals as read/write workflows. A client lists them
with `prompts/list` and asks for one with `prompts/get`; prompts are scoped to the token, so a
boards-only token sees only the OKR prompt. Each prompt points at a derived reading tool so the
agent receives the domain's numbers instead of recomputing WIP, age or rollups, then names the
ordinary write tools for actions a person confirms.

| Prompt | Reading tool / REST route | Write follow-ups (after confirmation) |
| --- | --- | --- |
| `wip-standup` | `wip_standup` / `GET /api/v1/rituals/wip-standup` | `move_item`, `update_item`, `block_item`, `unblock_item`, `add_note` |
| `queue-bottlenecks` | `queue_bottlenecks` / `GET /api/v1/rituals/queue-bottlenecks` | `move_item`, `update_item`, `block_item`, `add_note` |
| `weekly-okr-rollup` | `okr_summary` / `GET /api/v1/rituals/okr-summary` | `map_initiative`, `unmap_initiative`, `add_note` |

Example `prompts/get`:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "prompts/get",
  "params": { "name": "wip-standup", "arguments": { "boardId": "b-atlas" } }
}
```

**Ageing WIP before standup.** Call `wip_standup` (optionally with a team `boardId`). It returns
in-flight cards per board cards flow and In Progress cell, oldest first, with days in stage,
assignee, blocked reason and waiting-on work, plus delivery WIP limits and their at/over-limit
state. Report over-limit columns first, then the oldest cards; a confirmed action reads
`get_board`/`get_item` and calls `move_item`, `block_item` or `add_note`. A WIP or exit-criteria
refusal is reported in its own words.

**Queue bottlenecks across stacked delivery boards.** Call `queue_bottlenecks` for every active
team board and the active program stacks that link them. Each queue cell reports count, oldest and
average age, blocked/waiting/unowned counts and the governing WIP limit; each stack sums its linked
team boards. Use the largest/oldest queues to suggest pull or unblock actions, then the same read →
confirm → write loop with `move_item` or `add_note`.

**Weekly OKR roll-up.** Call `okr_summary` (optionally with a `periodId`). For every objective it
reports completeness from the work below (`null` for no coverage), health and reasons, key results
as statements, mapped initiatives with stage and state, and the unserved-objective and
unmapped-initiative gaps. Never invent a typed score or target; to fix a gap a person confirms the
mapping and the agent calls `map_initiative` or `unmap_initiative` (top-level initiatives only,
one objective per initiative).

## The tools

Reads:

| Tool | Scope | What it returns |
| --- | --- | --- |
| `whoami` | `items:read` | the person, their role, the token's name and its scopes |
| `list_boards` | `boards:read` | every board: id, name, band, archived, WIP enforcement |
| `get_board` | `boards:read` | one board with its lane trees (one initiatives flow and one or more cards flows, each named), its placements, and the items on it |
| `search_items` | `items:read` | items whose title contains your text. It is a plain substring search, not a query language |
| `list_items` | `items:read` | items filtered by board, lane, type, text, person (`me` or an id), unassigned, blocked, due date, stage and `updatedSince` |
| `list_activity` | `items:read` | the event stream — created, moved, blocked, unblocked, noted, edited, health and mapping events — oldest first |
| `list_attention` | `items:read` | work needing a look — Blocked, Waiting on, Overdue, Due soon, Late sub-task, Late start, Stale, Unowned — with counts, scoped by board or person |
| `wip_standup` | `items:read` | ageing in-flight work per team board and In Progress cell, oldest first, with days in stage and WIP limits |
| `queue_bottlenecks` | `items:read` | queue counts, ages, blocked/waiting/unowned and limits per team board, plus program stack totals |
| `okr_summary` | `boards:read` | objectives per period with completeness, health, key results, mapped initiatives and coverage gaps |
| `get_vocabulary` | `boards:read` | the issue types a new item can wear, board templates, board categories, board labels, periods, objectives and key results |
| `get_item` | `items:read` | one item: fields, parent, placements, revision, rollup, history, `dependsOn` and `blocks` |
| `list_objectives` | `boards:read` | objectives, with the completeness their work gives them (`null` when no work serves one), and their key results |
| `list_people` | `people:read` | ids and names, so an assignee is a person, not a guess |
| `workspace_summary` | `boards:read` | counts, the board list, and the columns of the first team board with how many items each holds |

Writes:

| Tool | Scope | What it refuses |
| --- | --- | --- |
| `create_item` | `items:write` | a board, lane, type, parent, tag or assignee that does not exist; a lane of the wrong kind of flow; a `size`, because boards count issues, not points; a `createdById`, because the server records the creator; a date that is not a real `YYYY-MM-DD` day, or a target start after target end |
| `update_item` | `items:write` | a missing or stale `baseRev`, returning the current item; a change of type into or out of Initiative or Sub-task (`invalid`); a `size`; a `createdById`; a date that is not a real `YYYY-MM-DD` day, or a target window that would run backwards; a parent that is not an initiative, or would make a cycle; a card a person has open (`423`) |
| `move_item` | `items:write` | a card moving forward out of a cell with unticked exit criteria; a `block` lane at its limit; a `justify` lane without a reason; a card into an initiatives cell, or an initiative into a cards cell; an initiative across its section |
| `convert_to_initiative` | `items:write` | an item that is already an initiative; a filed-away card; a portfolio board; a card not placed on that board; a board with no initiatives cell for the card's stage |
| `set_parent` | `items:write` | a parent that is not an initiative, the item itself, one of its own descendants, or a discovery option (as child or parent) |
| `add_dependency` | `items:write` | a self-link, a link along the decomposition (parent or descendant), a link that would close a loop, or a dependent item a person has open (`423`) |
| `remove_dependency` | `items:write` | two items that are not linked; a dependent item a person has open (`423`) |
| `block_item` | `items:write` | a missing or stale `baseRev`; a card a person has open (`423`) |
| `unblock_item` | `items:write` | a missing or stale `baseRev`; a reason given while unblocking; a card a person has open (`423`) |
| `map_initiative` | `items:write` | an item that is not a top-level initiative, or an initiative a person has open (`423`) |
| `unmap_initiative` | `items:write` | the same refusals as `map_initiative` |
| `add_note` | `items:comment` | an empty note, or one over 2000 characters. It changes no field and takes no revision, so a move by somebody else cannot block it; the note lands in the card's Comments with its mentions, and the entry says which token wrote it |

A card somebody has open in the app belongs to that person while they read it: content, block and
relationship writes answer `423 locked` and name the holder, while a move and a note are still allowed.
Read the card first; the lock is a different answer from a stale revision. A list answer includes a
`nextCursor` when there is another page. Pass it back to continue.

**There is no tool that generates work.** The app records what people wrote. `create_item` records what the agent was
asked to file, and the words are the agent's to choose, within that request.

There is no bulk write, no `force` argument, no SQL or filter expression, and no unauthenticated mode.
A batch of twenty cards is twenty calls, and each is accepted or refused on its own.

## Give the agent the skill

[`skills/kanbantoolkit/SKILL.md`](../skills/kanbantoolkit/SKILL.md) is the same knowledge as this page, written for a model to load: the
shape of the work, the rules that will refuse it, the order to read in, and the refusal codes.

## When a tool refuses

A refusal is a normal answer, not a crash: the result has `isError: true` and a sentence a person can
read:

```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "result": {
    "content": [{ "type": "text", "text": "Done is at its limit of 1, so a reason is needed to move into it." }],
    "structuredContent": { "error": "reason_required", "details": { "laneId": "l-done", "limit": 1 } },
    "isError": true
  }
}
```

`structuredContent.error` is a stable code, the same one `/api/v1` uses:

| Code | Meaning | What to do |
| --- | --- | --- |
| `exit_criteria_open` | the card is moving forward out of a cell with unticked exit criteria | tick them in the card, then move again — or move it backwards to an earlier stage |
| `wip_blocked` | the lane is full, and its board does not let work over the limit | move elsewhere, or ask someone to free space |
| `reason_required` | the lane needs a reason to accept the card | repeat the move with the reason |
| `section_fixed` | an initiative cannot leave its section | move it within the section |
| `parent_invalid` | the parent is not an initiative, would create a cycle, or touches a discovery option | choose a different parent, or commit the option first |
| `stale` | the item changed since you read it; the answer includes the current item | read the new revision and decide again |
| `role_forbidden` | your role does not allow this change | ask an administrator, or use a different account |
| `invalid` | a field is missing or not allowed | correct the field named in `details` |
| `not_found` | the id is not on this instance, or not in this workspace | search again |
| `conflict` | an item with that id already exists | use a new id, or leave it out for the server to choose |

A token that cannot write has no write tools: its `tools/list` does not include them.

## Troubleshooting

- **The agent sees no tools.** The MCP connection failed, or the configuration is wrong. Check the URL or
  the `npm --prefix` path first.
- **`401` with `invalid_token`.** The token was revoked, has expired, or belongs to an account that is no
  longer a member. Create a new token.
- **The agent can read but not write.** The token is read-only. Create a token with `items:write`.
- **The bridge says it is unreachable.** Check `KANBANTOOLKIT_URL`, and whether the instance is running.
- **The bridge says there is no credential.** Set `KANBANTOOLKIT_TOKEN_FILE`, or run `login` again.
- **A write answers `stale`.** Someone changed the item after you read it. The answer includes the current
  item, so use its `rev` and decide again.

## The rule

An agent writes what a person asked for, chooses the words of a card it was asked to file, and may
not invent work.

## Out of scope, on purpose

- **Prompts and sampling.** This is a server that lets an agent read and write the board, not a chat
  feature inside Kanban Toolkit.
- **Server-initiated streams.** There is no `GET /mcp` event stream. The tools are request and
  response.
- **An unauthenticated mode.** The history has to be able to say who acted.
