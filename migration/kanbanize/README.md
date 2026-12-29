# Kanbanize converter

Turns a Kanbanize (Businessmap) export into a workspace file for the Kanban Toolkit. The reader is
`read.ts` (`readExport(dir)`, output types in `types.ts`); the conversion is `convert.ts`
(`convert(exp, { boards })`); `cli.ts` is the command line.

## Trademarks

Kanbanize and Businessmap are trademarks of Businessmap Ltd. Kanban Toolkit is not affiliated with,
associated with, authorized by, endorsed by, or sponsored by Businessmap Ltd.

## Usage

```
npm run migrate:kanbanize -- convert --export <folder> [--boards 20,23,24,25,26] --out <folder>
```

`--export` is the export folder (`rohdaten/`, `anhaenge/`), `--boards` the Kanbanize boards to convert
(default 20, 23, 24, 25, 26), `--out` the folder for the results; it is created when missing. The
command writes

- `workspace.json`: the workspace file the server imports (`POST /api/workspace/import`, or `import` below),
- `report.json`: numbers per board and in total (`cards` by state, `flows`, `cells`,
  `checklistPoints`, `edges`, `dependencies`), the
  counters (`counters`), all warnings with code and id (`warnings`) and the card ids with a shortened
  description (`oversized`). A counter marked "Warning, Counter" below also has one warning per card it
  counts, with the same code: `counters.<code>` stays a number, and `warnings` names the cards (see
  "Warning and counter codes"),
- `oversized/<card_id>.html`: the full HTML of each description that had to be shortened.

It prints the numbers per board, the number of warnings per code and the paths. Neither the files nor
the output contain a title, a description, a comment or a person's name: only ids, codes and numbers.

Exit code 0 is success, 1 an error (one line, `workspace.json` is written last and under a temporary
name, so a failed run leaves no half-written file), 2 an unknown command or a missing or unknown
argument (the usage is printed). The same export always gives byte-identical `workspace.json` and
`report.json`, on any day: nothing in them depends on the time of the run.

A card id that is in the export twice (in `cards_full.json` and on an archive page, or on two pages) stops
the run with one line naming the card and both files, before anything is converted.

**Finished live cards.** A live card in a Done column (section 4 or 5) with an end time
(`last_end_time`) is imported as resolved at that time. The Toolkit files resolved work away by itself a
week after it was finished (`AUTO_ARCHIVE_DAYS` in `src/domain/autoArchive.ts`), and it does so when the
app is opened (`runAutoArchive` in `src/store.ts`): a card that was finished more than seven days before
the first opening leaves the board then and is archived with that moment's time. The report names these
cards with the counter `finished_live`, whatever their age, so the same export gives the same report.
That is why `cards.live` in `report.json` can be higher than what the board shows after it was
first opened: the difference is at most `finished_live`, and the cards are in the Archive.

## `import` and `attachments`

The order of a migration is `convert`, then `import`, then `attachments`. The first two run once; `attachments` can run as often as you like, because the export is still receiving files.

```
npm run migrate:kanbanize -- import --file <out>/workspace.json --url <instance>
npm run migrate:kanbanize -- attachments --export <folder> --out <out> --url <instance> [--boards 20,23,24,25,26]
```

**Token.** The token lives only in the environment variable `KT_TOKEN`: never in an argument, a file or an output, and not in an error message either (what the network layer quotes is cut down to a fixed word). It is an API token of the instance with these scopes:

| Command | Route | Scope of the token |
| --- | --- | --- |
| `import` | `POST /api/v1/workspace` | `workspace:admin` (the token's owner must be an administrator of the instance) |
| `attachments` | `GET` and `POST /api/v1/items/:itemId/attachments` | `items:read` and `items:write` (the owner needs a role that may change cards) |

```
export KT_TOKEN=…   # keep it out of the shell history
```

**`--url`** is the address of the instance. `https://` is accepted, and `http://` only for `localhost` and `127.0.0.1`; anything else (and an address with a user name or password) is refused, so a token never crosses a network in clear text.

**What the instance needs.** For `import` an empty instance: if it already has boards it answers 409, the command says so, exits with 1 and changes nothing. For `attachments` a configured file store (a bucket, the `S3_*` variables); without one the instance answers 503 `attachments are not configured` and the command stops after the first request. `POST /api/v1/workspace` takes a body of up to 16 MiB, like the session import; a larger file is answered with 413 and nothing changes.

### `import`

Reads `--file`, posts it to the instance and prints the counts the instance answers with (`Boards`, `Karten`) and nothing else. Exit 0 on success, 1 on every refusal (409: the instance has boards; 413: too large; 422: not readable; 401/403: token).

The post is sent once. A 429 (request limit) is waited out as for `attachments`, because a 429 has written nothing. A network error or the timeout (5 minutes) is not repeated: the instance may have imported the file before the connection broke, and a second post would then be answered with 409. The command says that it is unclear whether the import arrived, and exits with 1. Check the instance (are the boards there?) before running `import` again.

### `attachments`

Uploads the files of the export to the cards and writes the result to `<out>/attachments-report.json`.

- Which cards count: the cards in `<out>/workspace.json` (ids `kz-card-<card_id>`), that is, exactly the ones that were imported, not a fresh conversion. `--boards` narrows further (cards of other boards then count as `noCard`).
- Jobs: every entry of `anhaenge/manifest.json` with a file is one job with the id `kz-att-<attachment_id>`, the original name, the checksum from the manifest and the creation time of the card (left out of the upload when the card has none); every file `<out>/oversized/<card_id>.html` is one job with the id `kz-desc-<card_id>`, the name `description-original.html`, the type `text/html` and the checksum of the file.
- Repeatable: before sending, the command asks the instance for each card which attachments it has (`GET`) and skips those. A second run sends no bytes; a new file in the export is the only thing that is added. A 200 from the upload route (somebody else uploaded in between) also counts as `alreadyThere`.
- When the instance's request limit is reached (429 `rate_limited`, per token and minute), the command waits the seconds the answer names plus one (at most 120 per wait, at most five waits per request), prints one line with the number of seconds and repeats the request; after five waits the job fails with `429` and the run goes on. A network error is repeated once after two seconds (an upload is safe to repeat: the instance keeps one file per attachment id). The limit is the server setting `API_RATE_LIMIT` (requests a minute per token, default 120); raising it makes the run faster.
- The checksum of the file is computed and compared with the manifest before sending; if it differs, nothing is sent. One file is read at a time, never all of them at once.
- Nothing stops the run except an answer that every further upload would get as well: 401 (token refused), 403 (`scope_required`: a scope is missing; `role_forbidden`: the owner's role is too low), 503 `attachments are not configured` (no file store) and 503 because the instance has not finished migrating. Then `stopped` in the report holds the reason and the number of jobs not tried, one message is printed, and the exit code is 1.

Output and report name ids, counts and reasons, never a file name. Exit 0 if nothing failed and nothing was stopped (`noFile` and `noCard` are not errors: they wait for files), otherwise 1.

**`attachments-report.json`** has no time in it, so the same state gives the same bytes; it is written under a temporary name and then renamed. Every job lands in exactly one of the counts:

| Field | Meaning |
| --- | --- |
| `uploaded` | The file was uploaded (201). |
| `alreadyThere` | The card had the attachment already, with the same checksum (or the instance holds none), or the instance answered the upload with 200. No bytes were sent. |
| `noFile` | There is no file (yet): a manifest entry without a file (`pfad: null`), a file the manifest names that is missing on disk, or an attachment the card lists that the manifest does not know. A later run picks it up once the export has it. |
| `noCard` | The card was not converted or imported (not in `workspace.json`, or excluded by `--boards`). |
| `failed` | A list of `{ id, reason }`. Reasons: `checksum` (the file differs from the manifest; nothing sent), `changed` (see below), `duplicate` (see below), `too_large` (over 25 MB), `name_too_long` (over 255 characters), `name_empty`, `read_error`, `network`, `bad_response`, otherwise the status code, for some with the instance's code (`409 conflict`, `422 checksum_mismatch`, `404 not_found`). Never a text from the answer, so a redirect (3xx) is its status code. |
| `ids` | The attachment ids per outcome (`uploaded`, `alreadyThere`, `noFile`, `noCard`); the failed ones are in `failed`. |
| `cards` | The card ids per outcome, and `failed`. |
| `stopped` | Only when the run ended early: `reason` and `notTried` (jobs that were not tried; they are in none of the counts). |

The counts add up to the number of jobs (manifest entries, attachments a card lists without a manifest entry, and originals of shortened descriptions), and after a stop plus `notTried`.

**`changed`.** The instance already holds that attachment id with a different checksum: the export replaced the file under the same `attachment_id`, or a later conversion rewrote `oversized/<card_id>.html`. Nothing is sent, and the stale file stays. To replace it, delete the attachment on the card in the app, then run `attachments` again.

**`duplicate`.** The manifest has several entries for one `attachment_id`. One stands for it (the one whose card was imported, then the one with a file, then the first); every other entry is counted as failed with this reason and nothing is sent for it.

## Conversion rules

- Board: a Kanbanize board becomes a team board `kz-board-<id>`. Tags and stickers become the board's
  tags; the card types of the initiatives become its initiative categories. People, card types and
  the Toolkit's own "no type" become the workspace's people and issue types.
- Workflow and lane: every lane of a cards workflow is a cards flow of its own
  (`kz-flow-<workflow>-<lane>`); the initiatives workflow of a board becomes its initiatives flow, with
  the four typed columns only. A board without a cards workflow gets an empty cards flow.
- Column: section 1 to 5 map to Backlog, Not started, In progress and Done (5 under Done). A column
  is a cell `kz-col-<column>-<lane>`; child columns split their parent. A column limit becomes the
  cell's limit when the workflow has one lane. A column's flow type becomes the cell's lane kind
  (1 activity, 2 queue). Its exit criteria have no home here yet and are reported dropped (see
  the codes below).
- Card: fields, Markdown description, priority (1 urgent, 2 high, 3 none, 4 low), dates,
  tags, people, block with reason, subtasks as the checklist. A card's own colour and its ticked
  exit criteria are reported dropped (see the codes below).
  An archived or discarded card keeps its state and time. The history is built from what the export
  knows: creation, first time in each stage, comments, archiving or discarding.
- Links: `parent`/`child` become a decomposition edge, `predecessor`/`successor` a dependency.
  `relative` links have no counterpart here and are reported dropped, as is any parent or dependency
  link the Toolkit's rules refuse — each by pair, so the loss is named rather than misfiled.
- What the server would cut is an error (see the fatal codes below), not a warning.

## What the editor forces on a description

The Toolkit's description editor loads `renderMarkdown(text)` and writes back what it makes of it; a
description that differs afterwards is saved again the first time somebody opens the card. So the
converter writes descriptions in the one form that round trip leaves alone, and that changes the
source in these ways (all of them are also in the Markdown, none is reported per card except where a
code is named):

- Every block is a paragraph of its own with one blank line between blocks; a line break in a paragraph
  starts a new paragraph, a table row is a paragraph (cell texts joined with ` | `).
- Headings deeper than level 3 become level 3. Numbered lists count from 1 (`list_number_dropped`).
- The Toolkit has no nested lists. A numbered list with an item that holds a list or another block that
  would split it is written as text lines `1.` + U+2060 + the item, the sublist as a bullet list after
  each, so the numbers stay (`marker_protected`). Text after a sublist in the same item stays behind it,
  as a paragraph.
- A line break or paragraph inside a list item becomes a single space: an item is one line, the list keeps
  its numbering, and an empty item is left out.
- A link with only an image is written with the image's alternative text (else `Image: <file name>`, else
  the address) as its label. An address the Toolkit does not link (another scheme, a path, an anchor, an
  address it cannot read) is written behind the text, `Text (address)` (`link_as_text`).
- Typed text that looks like a link, `[text](address)`, is written with the address in the form the
  editor gives it back; if the Toolkit would not take the address, U+2060 sits between `]` and `(`
  (`marker_protected`).
- A literal `*` becomes U+2217 (`stars_replaced`): the renderer reads any two stars as emphasis and has no escape.
- A line of plain text that begins like a list or heading gets an invisible U+2060 after its marker
  (`marker_protected`).
- A link address is written the way the editor writes it back (`http://a.invalid` becomes
  `http://a.invalid/`, special characters are percent-encoded, `(`, `)` and `*` are encoded). A link
  with nothing to show is dropped, neighbouring links to one address are one link.
- Bold and italics are written per run of text: nested or neighbouring marks of one kind are one mark,
  a mark around a link goes inside the link, code takes neither a link nor another mark.
- The private-use characters U+E000 to U+E005 in the source are removed (the converter uses them
  internally).
- Runs of blanks and blanks at the line ends are removed, outside code blocks.

## Comments, subtasks and notes

Comments, subtask texts, the block reason, the note of a ticked criterion and the discard comment are plain
text in the Toolkit, with no editor and no Markdown (`htmlToText` in `html.ts`). Tags go, entities are
decoded, a `<br>` and the end of a paragraph, list item, table row, heading, quote, code block, list or
table is a line break, blanks at the line ends and blank lines are removed. Nothing a person wrote is left
out without a count:

- A link keeps its address behind its label, `Label (address)`; only the label when it shows the address
  already, only the address when there is no label. A `tel:` or `mailto:` address loses its scheme and its
  percent-encoding, so the number or the mail address reads as it is.
- An image is `[Image: <file name>]` (see "Images"); one without a usable name is counted (`image_dropped`).
- A check box of a to-do list is `[x] ` or `[ ] ` in front of its point.
- A literal `<` or `>` in the text stays (`Preis < 5 und > 3`).

The length limits (2,000 characters for these texts) apply to the finished text, addresses included; a
text that is cut is reported as before (`text_shortened`).

## Images

Images pasted into a description, a comment or a subtask are files Kanbanize keeps on its own server
(`/inlineImages/...`), images on somebody else's server, or `data:` addresses. The export holds none of
these files, and the converter carries no image file over: `attachments` uploads the attachments of a card
(the manifest) and nothing else. In place of an image there is:

- in a description, `[Image: <file name>]` for an image with a relative address. An image with an address
  on another server (a scheme or `//host`), one with a `data:` address and one without a file name are left
  out; a link that holds only such an image keeps the image's alternative text, else the link's address, as
  its label. A card with such an image is counted once (`image_dropped`).
- in a comment, a subtask, a block reason or a note, `[Image: <file name>]` for an image whose address has a
  file name, wherever it is. An image with a `data:` address or without a name is left out and counted
  (`image_dropped`).

## Not migrated

The converter reads these values and does not carry them over, or does not read them at all. None of them is
counted or named in the report — except the groups the codes table names as dropped (card colour,
relative links and refused fallbacks, exit criteria and their ticks), which are counted and
named precisely because carrying them over was considered and declined.

- Board: `is_archived` (an archived board is converted like any other); `workspaces.json` is not read.
- Workflow: its description.
- Lane: its description and its colour.
- Column: its colour and `cards_per_row` (its description becomes the note of the cell).
- Card type and tag: the description of a card type, and whether a type or tag is enabled (a disabled one is
  carried like an enabled one). A person's avatar.
- Card: `custom_id`, `size`, `custom_fields`, the `reason_id` and `block_type` of a block (its comment
  becomes the reason), `outcome_ids` and `links_from_outcomes`, `milestone_ids`, `watcher_ids`, `doc_ids`,
  `annotations`, `cover_image`, of `initiative_details` everything but the planned start and end (`track`,
  `actual_start_time`, `actual_end_time`, the date sync settings), the time counters
  (`current_cycle_time`, `current_logged_time`, `current_block_time`), `child_card_stats`, and the times
  `first_end_time`, `last_request_time`, `last_start_time` and `last_modified` (the history takes the
  creation, the first request, the first start and the last end; `in_current_position_since` is when the
  card entered its cell). The `link` of a card's attachment (the file comes from the manifest).
- Subtask: its creation time.
- Comment: its attachments (the reader takes the text, the author and the time only), its `type`, its
  `last_modified` and `ai_provenance`.
- Manifest (`anhaenge/manifest.json`): `quelle`, `bytes` and `fehler` (the checksum `sha256` is what is
  compared; an entry without a file is `noFile`).

## Warning and counter codes

Warnings (`warnings`) have a code and an id (`ref`, a Kanbanize id or a pair `a-b`); counters
(`counters`) count how often something happened. A code marked **fatal** stops the command.

A code that is "Warning, Counter" and counts cards is both: `counters.<code>` is the number of cards, and
`warnings` has one entry per card with that code and the card id as `ref`, so the two agree. For example
(invented ids):

```json
"counters": { "finished_live": 2, "stars_replaced": 1 },
"warnings": [
  { "code": "stars_replaced", "ref": "4711" },
  { "code": "finished_live", "ref": "4711" },
  { "code": "finished_live", "ref": "4802" }
]
```

| Code | Kind | Meaning |
| --- | --- | --- |
| `board_missing` | Warning | A requested board has no structure in the export. |
| `board_without_cards_workflow` | Warning, Counter | The board had no cards workflow; an empty cards flow was made. |
| `disabled_workflows_skipped` | Counter | A disabled workflow without cards was left out. |
| `workflow_without_lane` | Warning | A workflow has no lane and was left out. |
| `initiatives_multiple_lanes` | Warning | The initiatives workflow has several lanes; only the first becomes the flow. |
| `column_without_section` | Warning | A column in a section the Toolkit has no stage for was left out. |
| `limit_over_lanes` | Counter | A column limit counts all lanes and is kept as a note in the cell's description. |
| `cell_limits_not_carried_over` | Counter | Cell limits of the board were not carried over. |
| `lane_section_limits_not_carried_over` | Counter | Limits of a lane section were not carried over. |
| `merged_areas_not_carried_over` | Counter | Merged areas were not carried over. |
| `card_type_name_reserved` | Warning | A card type is named like the reserved type Initiative and was renamed. |
| `cells_over_limit` | Warning, **fatal** | The design has more than 2,000 cells (limit 2,000). |
| `cards_outside` | Counter | A card of a board that is not converted was left out. |
| `card_without_cell` | Warning, **fatal** | A card of a converted board got no cell (a fault; the structure should always name one). |
| `cell_substituted` | Warning | The card's lane or column is gone; it was put in another cell (`lane` or `column`). |
| `time_missing` | Warning | The card has no creation time (0 is used). |
| `archive_time_missing` | Warning | An archived or discarded card has no time for it. |
| `person_missing` | Warning | A user id is not in the user list; the person was left out. |
| `category_missing` | Warning | The card type of an initiative is not in the card types; no category is set. |
| `card_type_missing` | Warning | The card's type is not in the card types; it gets the Toolkit's "no type". |
| `tag_missing` | Warning | A tag or sticker of a card is not in the board's tags. |
| `colour_unknown` | Warning | The card's colour is not a hex colour; no colour is carried over. |
| `colour_dropped` | Warning | The card has a colour; this app has no per-card colour, so it was left out. |
| `priority_unknown` | Warning | The priority is not 1 to 4 (detail: the value); no priority is set. |
| `text_shortened` | Warning | A title, note or checklist text was cut to the server's length (detail: the original length; not fatal). |
| `description_shortened` | Warning | A description over 20,000 characters was shortened; the full HTML is in `oversized/<card_id>.html` (not fatal). |
| `description_not_stable` | Warning | The Toolkit's description editor would rewrite this description when the card is opened (checked by running its own functions, `roundtrip.ts`). Nothing is cut; the text is kept as converted. After the conversions listed under "What the editor forces", only these inputs stay unstable: a single backtick or three backticks in running text (the renderer pairs them across blocks or turns them into a placeholder), a cut at 20,000 characters inside a code block, and marks the editor cannot keep apart. |
| `marker_protected` | Warning, Counter | Cards whose description has a line of plain text that begins like a list or a heading (`- `, `1. `, `# `); it got U+2060 after the marker. |
| `list_number_dropped` | Warning, Counter | Cards whose description has a numbered list that did not start at 1; the editor numbers every list from 1, so the start value is gone. |
| `link_as_text` | Warning, Counter | Cards with a link whose address the Toolkit does not link (another scheme such as `x-webdoc://`, a relative path, an anchor, an unreadable address); the address is written behind the text as `Text (address)`. |
| `stars_replaced` | Warning, Counter | Cards whose description had a literal `*` replaced by U+2217, because the Toolkit reads any two stars as emphasis and has no escape. |
| `image_dropped` | Warning, Counter | Cards with an image that was left out: in the description one that is not written as `[Image: <file name>]` (another server, `data:`, no file name), in a comment, subtask, block reason or note one with a `data:` address or no file name (see "Images"). |
| `finished_live` | Warning, Counter | Live cards in a Done column (section 4 or 5) with an end time. The Toolkit archives each of them by itself seven days after that time, when the app is opened (see "Finished live cards"); counted whatever their age. |
| `checklist_shortened` | Warning, **fatal** | A card has more than 200 checklist entries (limit 200). |
| `history_shortened` | Warning, **fatal** | A card has more than 2,000 history entries (limit 2,000). |
| `entry_without_time` | Warning | A comment (no time or no text) or a tick (no time) was left out. |
| `comments_missing` | Warning, Counter | The export holds fewer comments than the card has (detail: found of total). |
| `self_link` | Counter | A card linked to itself; ignored. |
| `target_outside` | Warning | A link goes to a card that is not converted (ref: the card inside, detail: the other). |
| `parent_link_dropped` | Warning | A parent link the Toolkit refuses was dropped (detail: the reason). |
| `dependency_dropped` | Warning | A dependency the Toolkit refuses was dropped. |
| `relative_dropped` | Warning | A relative link; this app has no peer link between cards, so it was dropped. |
| `exit_criteria_dropped` | Warning | A column's exit criteria were dropped (detail: how many). |
| `criteria_ticks_dropped` | Warning | A card's ticked exit criteria were dropped (detail: how many). |
| `edges` | Counter | Decomposition edges made. |
| `dependencies` | Counter | Dependencies made. |
| `initiative_moved` | Warning, Counter | An initiative's cell did not allow its work below; it moved to the first cell that does. |
| `initiative_without_cell` | Warning | No cell of the initiatives flow allows the initiative; it stays. |

Besides the codes, `convert` compares the length of every list before and after the server's parsers
(`parseWorkspace`, `readDesign`; per card the checklist, history, tags and
people) and stops with a message naming the list, the card and the limit if any list became shorter.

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
| 105 Send invitations | live | 1, 12, 1005 (flow type 2) | link successor 104; a link to card 9999, which is not in the export; description with a `<br>` inside a paragraph |
| 106 Collect feedback | live | 1, 12, 1004 | type 2; a comment file (two comments) that wins over `last_comment` |
| 107 Write the annual report | live | 1, 12, 1002 | description over 20,000 characters; no single card file, so no links or tags; attachment 5002 |
| 108 Close the books | live | 1, 12, 1006 | ticked criteria 2 (no comment) and 3 (with a comment), in the second lane; in Done with an end time (`finished_live`) |
| 109 Open day programme | live | 4, 41, 4003 | initiative with children 110 and 103; planned start and end; owner, type, priority 2, tag |
| 110 Stage talks | live | 4, 41, 4002 | initiative that is a child of 109 and the parent of card 104; description with a link that holds only an image on another server (`image_dropped`) |
| 111 Season timeline | live | 5, 51, 5003 | card in the timeline workflow with planned start and end; description with literal asterisks |
| 112 Sweep the yard | live | 1, 11, 1001 | bare card with every default; the single file has `priority: null`; link relative to the archived card 201 (one-sided) |
| 201 Old poster design | archived (page 1) | 2, 21, 2003 | card of a disabled workflow; `last_comment` only; no single file, no links of its own (112 links to it) |
| 202 Retired idea | archived (page 1) | 1, 99, 1001 | lane that no longer exists; description with list items that contain a line break |
| 203 Cancelled stall | archived (page 2) | 1, 11, 999 | column that no longer exists; description with a literal `[text](address)`, a numbered list whose items hold a sublist, and text after a sublist |
| 301 Duplicate booking | discarded | 1, 12, 1002 | discarded card, no comment, no discard comment; description with links the Toolkit does not link (other scheme, no scheme) |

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
