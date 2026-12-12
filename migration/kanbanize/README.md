# Kanbanize converter

Turns a Kanbanize (Businessmap) export into a workspace file for the Kanban Toolkit. Run with
`npm run migrate:kanbanize` (the command arrives with a later step). The reader is `read.ts`
(`readExport(dir)`), its output types are documented in `types.ts`.

## The test export

`fixture/` is an **invented** export in the layout of a real one (`rohdaten/`, `anhaenge/`). Every
name and text is made up; nothing in it comes from real data. Tests read it through
`readExport(FIXTURE)`.

Ids are small on purpose: cards 1xx are live, 2xx archived, 3xx discarded; columns carry the workflow
number in their id (`1001` is a column of workflow 1, `4003` of workflow 4).

### Board 20, "Community Fair"

| Workflow | Type | Enabled | Lanes | Notes |
| --- | --- | --- | --- | --- |
| 1 Event preparation | cards | yes | 11 Planning, 12 Delivery | columns 1001 to 1007: `1002` has a limit of 3 (and a cell limit of 2 in lane 11), `1003` holds the nested columns `1004` (flow type 1) and `1005` (flow type 2), `1006` has three exit criteria (items 1, 2, 3) |
| 2 Spring market (retired) | cards | no | 21 | one archived card (201) |
| 3 Unused workflow | cards | no | 32, 31 (listed in that order) | no cards; columns 3001 to 3005 plus 3006 "Extra step", listed before 3003 in section 3: the display order differs from the id order, so the reader's ordering can be tested |
| 4 Goals | initiatives | yes | 41 | columns 4001 to 4005 |
| 5 Season | timeline | yes | 51 | columns 5001 to 5005; `5003` has a limit of 3 and a description (a limit in a workflow with one lane) |

Workflows 2 to 5 have one column per section (workflow 3 one more, see above) (id base `2000`, `3000`, ... plus the section number).
Lane 99 and column 999 do not exist in the structure.

### Cards

| Card | State | Where (workflow, lane, column) | What it exercises |
| --- | --- | --- | --- |
| 101 Plan the open day | live | 1, 11, 1006 | type, owner, two co-owners, priority 1, deadline, tag; links child to 102 and relative to 103 (a parent in a card workflow); ticked criterion 1 with a comment |
| 102 Book the hall | live | 1, 11, 1004 (nested) | blocked with a comment, priority 2, colour `e67e22`; link parent to 101; three subtasks (finished with owner and deadline, open with owner and deadline, open without either); a `last_comment` and no comment file; attachment 5003 whose file is missing |
| 103 Print flyers | live | 1, 11, 1002 | description with heading, list, link, table and check boxes; no type, no owner; two tags, two stickers; links relative to 101 and parent to 109; attachment 5001 |
| 104 Draft the schedule | live | 1, 12, 1001 | priority 4; planned start and end; links predecessor 105 and parent 110 |
| 105 Send invitations | live | 1, 12, 1005 (flow type 2) | link successor 104; a link to card 9999, which is not in the export |
| 106 Collect feedback | live | 1, 12, 1004 | type 2; a comment file (two comments) that wins over `last_comment` |
| 107 Write the annual report | live | 1, 12, 1002 | description over 20,000 characters; no single card file, so no links or tags; attachment 5002 |
| 108 Close the books | live | 1, 12, 1006 | ticked criteria 2 (no comment) and 3 (with a comment), in the second lane |
| 109 Open day programme | live | 4, 41, 4003 | initiative with children 110 and 103; planned start and end; owner, type, priority 2, tag |
| 110 Stage talks | live | 4, 41, 4002 | initiative that is a child of 109 and the parent of card 104 |
| 111 Season timeline | live | 5, 51, 5003 | card in the timeline workflow with planned start and end |
| 112 Sweep the yard | live | 1, 11, 1001 | bare card with every default; the single file has `priority: null`; link relative to the archived card 201 (one-sided) |
| 201 Old poster design | archived (page 1) | 2, 21, 2003 | card of a disabled workflow; `last_comment` only; no single file, no links of its own (112 links to it) |
| 202 Retired idea | archived (page 1) | 1, 99, 1001 | lane that no longer exists |
| 203 Cancelled stall | archived (page 2) | 1, 11, 999 | column that no longer exists |
| 301 Duplicate booking | discarded | 1, 12, 1002 | discarded card, no comment, no discard comment |

Other files: `rohdaten/comments/106.json` is the only comment file. `anhaenge/manifest.json` has three
entries: 5001 and 5002 exist on disk with correct `bytes` and `sha256` (5002 has no `content_type`),
5003 has `pfad: null` and an error.

### Times

All times are full ISO strings (`2026-01-05T09:42:00Z`), distinct per event and in the order a card
lives them: created, first request, first start, (end), in current position since, last modified,
archived or discarded. Comments, subtask completions and ticks fall between.

### Assumptions about the layout

As in the real export, `rohdaten/cards/<id>.json` is `{ "data": { card } }` and
`rohdaten/comments/<id>.json` is `{ "data": [ comments ] }`; the reader also accepts the bare forms.
Links among live cards are written on both cards with the inverse type; `link_type` is the role of the
linked card relative to the card that holds the link. Check boxes in a description use the CKEditor
`todo-list` markup of the real export.
