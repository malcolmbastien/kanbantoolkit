# Kanbanize converter

Turns a Kanbanize (Businessmap) export into a workspace file for the Kanban Toolkit. The reader is
`read.ts` (`readExport(dir)`, output types in `types.ts`); the conversion is `convert.ts`
(`convert(exp, { boards })`); `cli.ts` is the command line.

## Aufruf

```
npm run migrate:kanbanize -- konvertieren --export <Ordner> [--boards 20,23,24,25,26] --out <Ordner>
```

`--export` is the export folder (`rohdaten/`, `anhaenge/`), `--boards` the Kanbanize boards to convert
(default 20, 23, 24, 25, 26), `--out` the folder for the results; it is created when missing. The
command writes

- `workspace.json`: the workspace file the server imports (`POST /api/workspace/import`, or `einspielen` below),
- `bericht.json`: numbers per board and in total (`karten` by state, `ablaeufe`, `zellen`,
  `checklistenpunkte`, `kriterien`, `haken`, `kanten`, `abhaengigkeiten`, `verwandtePaare`), the
  counters (`zaehler`), all warnings with code and id (`warnungen`) and the card ids with a shortened
  description (`ueberlang`),
- `ueberlang/<card_id>.html`: the full HTML of each description that had to be shortened.

It prints the numbers per board, the number of warnings per code and the paths. Neither the files nor
the output contain a title, a description, a comment or a person's name: only ids, codes and numbers.

Exit code 0 is success, 1 an error (one line, `workspace.json` is written last and under a temporary
name, so a failed run leaves no half-written file), 2 an unknown command or a missing or unknown
argument (the usage is printed). The same export always gives byte-identical `workspace.json` and
`bericht.json`.

## Einspielen und Anhänge

Die Reihenfolge einer Migration: `konvertieren`, dann `einspielen`, dann `anhaenge`. Die ersten beiden laufen einmal; `anhaenge` darf beliebig oft laufen, weil der Export noch Dateien nachliefert.

```
npm run migrate:kanbanize -- einspielen --datei <out>/workspace.json --url <Instanz>
npm run migrate:kanbanize -- anhaenge   --export <Ordner> --out <out> --url <Instanz> [--boards 20,23,24,25,26]
```

**Token.** Das Token steht nur in der Umgebungsvariablen `KT_TOKEN`, nie in einem Argument, einer Datei oder einer Ausgabe (auch nicht in einer Fehlermeldung: was die Netzwerkschicht zitiert, wird auf ein festes Wort gekürzt). Es ist ein API-Token der Instanz mit diesen Rechten:

| Befehl | Route | Recht des Tokens |
| --- | --- | --- |
| `einspielen` | `POST /api/v1/workspace` | `workspace:admin` (der Besitzer des Tokens muss in der Instanz Administrator sein) |
| `anhaenge` | `GET` und `POST /api/v1/items/:itemId/attachments` | `items:read` und `items:write` |

```
export KT_TOKEN=…   # nicht in die Shell-Historie schreiben
```

**`--url`** ist die Adresse der Instanz. Erlaubt ist `https://`, und `http://` nur für `localhost` und `127.0.0.1`; alles andere (und eine Adresse mit Benutzername oder Passwort) lehnt der Befehl ab, damit das Token nie im Klartext über ein Netz geht.

**Was die Instanz braucht.** Für `einspielen` eine leere Instanz: hat sie schon Boards, antwortet sie mit 409, der Befehl sagt es, beendet sich mit Code 1 und ändert nichts. Für `anhaenge` einen eingerichteten Dateispeicher (Bucket, Variablen `S3_*`); ohne ihn antwortet die Instanz mit 503 `attachments are not configured`, und der Befehl bricht nach der ersten Anfrage ab. Die Route für `einspielen` nimmt höchstens 2 MiB Körper an (`/api/v1/…` hat die allgemeine Grenze, nur `/api/workspace/import` darf 16 MiB); eine größere Datei beantwortet die Instanz mit 413, und es ändert sich nichts.

### `einspielen`

Liest `--datei`, sendet sie an die Instanz und druckt die Zahlen, mit denen die Instanz antwortet (`Boards`, `Karten`), sonst nichts. Exit 0 bei Erfolg, 1 bei jeder Ablehnung (409: schon Boards; 413: zu groß; 422: nicht lesbar; 401/403: Token).

### `anhaenge`

Lädt die Dateien des Exports an die Karten und schreibt das Ergebnis nach `<out>/anhaenge-bericht.json`.

- Welche Karten zählen: die Karten aus `<out>/workspace.json` (Ids `kz-card-<card_id>`), also genau die, die eingespielt wurden, nicht eine neue Umwandlung. `--boards` engt weiter ein (Karten anderer Boards zählen dann als `noCard`).
- Aufträge: je Eintrag von `anhaenge/manifest.json` mit Datei ein Auftrag mit der Id `kz-att-<attachment_id>`, dem Originalnamen, der Prüfsumme aus dem Manifest und dem Anlegedatum der Karte; je Datei `<out>/ueberlang/<card_id>.html` ein Auftrag mit der Id `kz-desc-<card_id>`, dem Namen `beschreibung-original.html`, dem Typ `text/html` und der Prüfsumme der Datei.
- Wiederholbar: vor dem Senden fragt der Befehl je Karte, welche Anhänge sie schon hat (`GET`), und überspringt sie. Ein zweiter Lauf sendet keine Bytes; liegt eine neue Datei im Export, kommt nur sie dazu. Die Instanz erkennt eine wiederholte Id auch selbst (200 statt 201).
- Vor dem Senden wird die Prüfsumme der Datei gegen das Manifest gerechnet; weicht sie ab, wird nichts gesendet. Eine Datei wird immer einzeln gelesen, nie alle auf einmal.
- Nichts hält den Lauf an, außer einer Antwort, die jeden weiteren Upload gleich treffen würde: 401 (Token abgelehnt), 403 (Recht fehlt) und 503 `attachments are not configured`. Dann steht im Bericht `stopped` mit dem Grund und der Zahl der nicht versuchten Aufträge, eine Meldung erscheint, Exit 1.

Ausgabe und Bericht nennen Ids, Zahlen und Gründe, nie einen Dateinamen. Exit 0, wenn nichts fehlgeschlagen und nichts abgebrochen ist (`noFile` und `noCard` sind kein Fehler: sie warten auf Dateien), sonst 1.

**`anhaenge-bericht.json`** (ohne Uhrzeit: derselbe Stand ergibt dieselben Bytes; wird unter einem Hilfsnamen geschrieben und dann umbenannt). Jeder Auftrag landet in genau einer der Zahlen:

| Feld | Bedeutung |
| --- | --- |
| `uploaded` | Die Datei wurde hochgeladen (201). |
| `alreadyThere` | Die Karte hatte den Anhang schon (laut Liste), oder die Instanz antwortete auf den Upload mit 200. Es wurden keine Bytes übernommen. |
| `noFile` | Es gibt (noch) keine Datei: ein Manifesteintrag ohne Datei (`pfad: null`), eine Datei, die laut Manifest da sein müsste, aber auf dem Datenträger fehlt, oder ein Anhang, den die Karte nennt und das Manifest nicht kennt. Ein späterer Lauf holt sie nach, sobald der Export sie hat. |
| `noCard` | Die Karte wurde nicht umgewandelt oder eingespielt (nicht in `workspace.json`, oder durch `--boards` ausgeschlossen). |
| `failed` | Liste `{ id, reason }`. Gründe: `checksum` (Datei weicht vom Manifest ab, nichts gesendet), `too_large` (über 25 MB), `name_too_long` (über 255 Zeichen), `name_empty`, `read_error`, `network`, `bad_response`, sonst der Statuscode, bei einigen mit dem Code der Instanz (`409 checksum_conflict`, `409 conflict`, `422 checksum_mismatch`, `404 not_found`). Nie ein Text der Antwort. |
| `ids` | Die Anhang-Ids je Ergebnis (`uploaded`, `alreadyThere`, `noFile`, `noCard`); die der fehlgeschlagenen stehen in `failed`. |
| `cards` | Die Karten-Ids je Ergebnis, dazu `failed`. |
| `stopped` | Nur bei vorzeitigem Ende: `reason` und `notTried` (Aufträge, die nicht mehr versucht wurden; sie stehen in keiner der Zahlen). |

Die Zahlen ergeben zusammen die Zahl der Aufträge (Manifesteinträge, an der Karte genannte Anhänge ohne Manifesteintrag und Originale gekürzter Beschreibungen), bei einem Abbruch plus `notTried`.

## Regeln der Umwandlung

- Board: a Kanbanize board becomes a team board `kz-board-<id>`. Tags and stickers become the board's
  tags; the card types of the initiatives become its initiative kinds. People, card types and the
  Toolkit's own "no type" become the workspace's people and issue types.
- Workflow and lane: every lane of a cards workflow is a cards flow of its own
  (`kz-flow-<workflow>-<lane>`); the initiatives workflow of a board becomes its initiatives flow, with
  the four typed columns only. A board without a cards workflow gets an empty cards flow.
- Column: section 1 to 5 map to Backlog, Not started, In progress and Done (5 under Done). A column
  is a cell `kz-col-<column>-<lane>`; child columns split their parent. A column limit becomes the
  cell's limit when the workflow has one lane; flow type 1 is an activity, 2 a queue. Exit criteria
  become the cell's criteria.
- Card: fields, Markdown description, priority (1 urgent, 2 high, 3 none, 4 low), dates, colour,
  tags, people, block with reason, subtasks as the checklist, ticked criteria as `criteriaChecks`.
  An archived or discarded card keeps its state and time. The history is built from what the export
  knows: creation, first time in each stage, comments, archiving or discarding.
- Links: `parent`/`child` become a decomposition edge, `predecessor`/`successor` a dependency,
  `relative` a pair of related cards. What the Toolkit's rules refuse is kept as related cards.
- What the server would cut is an error (see the fatal codes below), not a warning.

## Warn- und Zählercodes

Warnings (`warnungen`) have a code and an id (`ref`, a Kanbanize id or a pair `a-b`); counters
(`zaehler`) count how often something happened. A code marked **fatal** stops the command.

| Code | Art | Bedeutung |
| --- | --- | --- |
| `board_fehlt` | Warnung | A requested board has no structure in the export. |
| `board_ohne_kartenablauf` | Warnung, Zähler | The board had no cards workflow; an empty cards flow was made. |
| `workflows_deaktiviert_leer` | Zähler | A disabled workflow without cards was left out. |
| `workflow_ohne_lane` | Warnung | A workflow has no lane and was left out. |
| `initiativen_mehrere_lanes` | Warnung | The initiatives workflow has several lanes; only the first becomes the flow. |
| `spalte_ohne_abschnitt` | Warnung | A column in a section the Toolkit has no stage for was left out. |
| `limit_ueber_lanes` | Zähler | A column limit counts all lanes and is kept as a note in the cell's description. |
| `nicht_uebernommen_zellenlimits` | Zähler | Cell limits of the board were not carried over. |
| `nicht_uebernommen_lane_abschnittslimits` | Zähler | Limits of a lane section were not carried over. |
| `nicht_uebernommen_zusammengelegte_bereiche` | Zähler | Merged areas were not carried over. |
| `kartentyp_name_reserviert` | Warnung | A card type is named like the reserved type Initiative and was renamed. |
| `kriterium_fehlt` | Warnung | A column names an exit criterion the export does not have. |
| `kriterium_gekuerzt` | Warnung | The text of a criterion was shortened to 2,000 characters (text only, not fatal). |
| `kriterien_ueber_grenze` | Warnung, **fatal** | A column has more than 50 exit criteria (limit 50). |
| `zellen_ueber_grenze` | Warnung, **fatal** | The design has more than 2,000 cells (limit 2,000). |
| `karten_ausserhalb` | Zähler | A card of a board that is not converted was left out. |
| `karte_ohne_platz` | Warnung, **fatal** | A card of a converted board got no cell (a fault; the structure should always name one). |
| `platz_ersetzt` | Warnung | The card's lane or column is gone; it was put in another cell (`lane` or `column`). |
| `zeit_fehlt` | Warnung | The card has no creation time (0 is used). |
| `archivzeit_fehlt` | Warnung | An archived or discarded card has no time for it. |
| `person_fehlt` | Warnung | A user id is not in the user list; the person was left out. |
| `art_fehlt` | Warnung | The card type of an initiative is not in the card types; no kind is set. |
| `kartentyp_fehlt` | Warnung | The card's type is not in the card types; it gets the Toolkit's "no type". |
| `tag_fehlt` | Warnung | A tag or sticker of a card is not in the board's tags. |
| `farbe_unbekannt` | Warnung | The card's colour is not a hex colour; the default is kept. |
| `prioritaet_unbekannt` | Warnung | The priority is not 1 to 4 (detail: the value); no priority is set. |
| `text_gekuerzt` | Warnung | A title, note or checklist text was cut to the server's length (detail: the original length; not fatal). |
| `beschreibung_gekuerzt` | Warnung | A description over 20,000 characters was shortened; the full HTML is in `ueberlang/<card_id>.html` (not fatal). |
| `checkliste_gekuerzt` | Warnung, **fatal** | A card has more than 200 checklist entries (limit 200). |
| `haken_gekuerzt` | Warnung, **fatal** | A card has more than 500 ticked criteria (limit 500). |
| `verlauf_gekuerzt` | Warnung, **fatal** | A card has more than 2,000 history entries (limit 2,000). |
| `eintrag_ohne_zeit` | Warnung | A comment (no time or no text) or a tick (no time) was left out. |
| `kommentare_fehlen` | Warnung, Zähler | The export holds fewer comments than the card has (detail: found of total). |
| `kriterium_ohne_zelle` | Warnung | A tick belongs to a criterion of a lane the card is no longer in; the criterion has no cell. |
| `verknuepfung_auf_sich` | Zähler | A card linked to itself; ignored. |
| `ziel_ausserhalb` | Warnung | A link goes to a card that is not converted (ref: the card inside, detail: the other). |
| `eltern_zu_verwandt` | Warnung | A parent link the Toolkit refuses became a related-cards pair (detail: the reason). |
| `abhaengigkeit_zu_verwandt` | Warnung | A dependency the Toolkit refuses became a related-cards pair. |
| `kanten` | Zähler | Decomposition edges made. |
| `abhaengigkeiten` | Zähler | Dependencies made. |
| `verwandt` | Zähler | Related-cards pairs made. |
| `verwandt_ausgelassen` | Warnung, Zähler, **fatal** | A related pair would exceed 200 related cards on a card (limit 200). |
| `initiative_umgesetzt` | Warnung, Zähler | An initiative's cell did not allow its work below; it moved to the first cell that does. |
| `initiative_ohne_platz` | Warnung | No cell of the initiatives flow allows the initiative; it stays. |

Besides the codes, `convert` compares the length of every list before and after the server's parsers
(`parseWorkspace`, `readDesign`; per card the checklist, history, related cards, ticks, tags and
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
