# AGENTS.md — Kanban Toolkit

## Hard rule: no full test suite without permission

Never run the full test suite until the user explicitly tells you to. This means do not run
`npm test` (the whole Vitest unit/server suite), `npm run coverage`, `npm run test:e2e`,
`CI=1 npm run test:e2e` or `npm run ci:local` unless the user asks for the full suite. During
development and before finishing a task, run only targeted tests for the files or areas you
changed (`npx vitest run <files>`, `npx playwright test <spec>`) plus the fast checks you need
(`typecheck`, `lint`, `spec:validate`). If a push is requested, still do not run the full
Playwright matrix or the full unit suite unless the user explicitly asks for it; wait for their
go-ahead. This rule overrides every later instruction in this file that says to run the full
suite before finishing or pushing.

## Hard rule: no Firebase, no Google tracking

Firebase and Google's tracking and cloud-AI services stay out of this project — runtime, build or
tooling. **Not allowed:** Firebase or Firestore; Google Analytics, Tag Manager, or any other Google
tracking or ads tag; Google Cloud (`gcloud`) and Vertex; Gemini and `gemini-cli`. Google Fonts
stays out too — the app sets its type with its own stack, so a third-party font host buys it
nothing.

**Sign-in belongs to the operator, not the vendor.** The app ships no identity provider and no vendor
endpoints. An instance signs people in with a password, with a magic link when a mail relay is
configured, or with the OIDC issuer the operator already runs (Google Workspace, Entra, Keycloak,
authentik and so on). `server/providers.test.ts` fails if a vendor's endpoints or credentials reappear
in the code. Every provider is optional: the app must run with none configured.

Federating with a *customer's* identity provider is the operator's deliberate choice, and this rule does
not forbid it.

The client is a static Vite + React SPA. `dist/` runs on any static host with no backend, and the demo
keeps its whole workspace in the browser's `localStorage`. On an instance the server is the source of
truth: the browser keeps a cache, and the server's answer to an accepted change is the version the app
keeps (`src/lib/repository.ts`). The same build is served by a Cloudflare Worker (`wrangler.jsonc`) or by
the self-hosted Node entry.

## OpenSpec: the behaviour source of truth

`openspec/specs/` is the normative description of observable behaviour. `AGENTS.md` keeps the
implementation invariants and house rules; `docs/` explains the product to people. When code, a guide
and a spec disagree, the spec is the reading to reconcile against — fix the one that is wrong rather
than leaving two answers.

An observable behaviour change starts as `openspec/changes/<change>/` with a proposal, a delta spec,
a design when the decision needs one, and a task checklist. Implement it, then archive it; archiving
merges the delta into the capability specs. A pure refactor or docs-only change sets `skip_specs:
true` rather than inventing a requirement. Taskmaster remains the candidate backlog; OpenSpec is the
contract for an active change and the current capability truth.

Use `npm run spec:validate` with the other checks. The installed OpenCode skills are
`/openspec-propose`, `/openspec-apply-change`, `/openspec-update-change`,
`/openspec-archive-change`, `/openspec-sync-specs` and `/openspec-explore`.

**Capture the spec from ordinary conversation — do not make the person learn OpenSpec.** When a
request changes observable behaviour, name the capability it belongs to, read the existing spec, and
create or reuse a change under `openspec/changes/<name>/` with a proposal, delta spec, design when the
decision needs one, and a task checklist. Summarise the capability, the scenarios that define done, and
anything explicitly out of scope; ask only about decisions that change the behaviour. Then implement,
keep `tasks.md` current, update the guides, and archive the change so `openspec/specs/` is current in
the same pull request. Use the installed skills rather than making the person type the CLI commands.

For a bugfix, first check whether an existing requirement already states the intended behaviour. If it
does, fix the code and add the regression test; do not invent a delta. A pure refactor or docs/tests-only
change uses `skip_specs: true` with a one-line reason. Taskmaster is the backlog; the OpenSpec change is
the contract for the work in hand.

## One application, two places to run it

Kanban Toolkit is both a service and a project someone can run themselves, so the server is a `fetch`
handler and nothing more: Hono's `app.fetch`, exported by a Worker on Cloudflare and served by a
Node process for a self-hosted instance. The two deployments differ in their entry file and their
bindings — never in a route, a query or a rule. `server/` holds what both run and must not import
`cloudflare:workers`, `D1Database`, `env.ASSETS` or any Cloudflare-only storage. Two entry files are
the only code that knows which runtime it is on: `worker/index.ts` for Cloudflare, and
`server/index.node.ts` for a self-hosted machine. Everything else is shared.

The schema is SQLite because D1 is SQLite, so `migrations/` applies unchanged to a file on a
self-hosted instance. The code reaches it through one `Database` interface, with D1 and a file
driver behind it.

`src/` stays static and works with no server at all — a self-hoster with no Docker, no SMTP and no
identity provider still has a board — and a second CI lane boots the Node entry so the second
runtime cannot rot. `docs/server-runtime.md` is the reasoning, `docs/roadmap.md` is the order.

Before finishing any task, run:

```bash
npm run scan      # scripts/scan-deps.sh — the same command CI runs
npm run spec:validate
```

It must pass. A bare `google` is no longer a violation, which is why the scan names the forbidden
things instead. (`README.md`, `AGENTS.md`, the script itself and the task backlog quote the rule by
name; `docs/` may name the identity providers an operator can connect, such as Google Workspace or
Entra, but the app itself never names a forbidden service.)

## Design tooling

`.agents/skills/` also carries optional, pinned design aids: `web-design-guidelines` (read-only
review checklist), `impeccable` (optional critique/audit workflows, with project telemetry off in
`.impeccable/config.json`) and `design-taste-frontend` (public-site visual experiments only). They
are developer tooling, never app dependencies, and they never override this file, OpenSpec or the
browser tests. No tooling may add external fonts, tracking or third-party runtime requests.
[Design tooling](docs/design-tooling.md) explains the pins and constraints.

## Taskmaster

Task generation is powered by the **OpenCode Go** subscription via a local header-injecting
proxy (see `scripts/opencode-go-proxy.mjs`). Start it before any `task-master` command:

```bash
npm run taskmaster:proxy    # terminal 1
task-master list            # terminal 2
```

- Models: `.taskmaster/config.json` → provider `openai-compatible`, baseURL
  `http://127.0.0.1:8788/v1`.
- Key: `OPENAI_COMPATIBLE_API_KEY` in `.env` (gitignored). Never commit it.
- Scoped PRD: `.taskmaster/docs/prd.md`.

## Conventions

- TypeScript strict; path alias `@/*` → `src/*`.
- Domain logic lives in `src/domain/` and must stay pure and framework-free; it is unit
  tested in `*.test.ts` (`npm test`).
- **A parent is set by dropping, and the rule is the model's — with a mouse or a finger.** A **card** dragged onto an
  initiative card becomes its child — a hierarchy edit rather than a move: the card stays in its own
  lane. An **initiative** dragged onto another is a *move*, not a hierarchy edit: dragging one
  initiative onto another means "put it with that one", so it lands in that cell, and its parent is
  set from its own panel or the card menu.
  The target is resolved from the **rectangles** of the initiative cards (`parentTargetUnder`),
  because a card is `pointer-events-none` while one is in the air, which is what lets the lane
  beneath it answer. `canSetParent` is the one rule — the parent must be an initiative, and an item
  is never its own ancestor — and it is read by both the store and the preview, so a target that
  lights up is a target the drop accepts. `setParent` refuses *before* dropping the old parent, so
  asking for something impossible cannot quietly detach the item instead, and it writes the change
  to the item's log. The bulk bar's **Roll up to** is the same act for a whole selection, in one
  write (`setParents`): the same rule is judged for every item *before* anything is written, so a
  selection that would cycle refuses as a whole rather than half-applying, and it offers only the
  candidates it would accept — a target that is listed is a target the operation takes.
  The card menu's **Set parent…** is the same rule with a click: every visible initiative `canSetParent`
  accepts lights up, including a linked band's initiative on a programme board, and a pick that is
  running suppresses the card menu (`openCardMenu` refuses while `parentPickId` or `childPickId` is set)
  until a target, Escape or Cancel ends it. The wide context menu has no **Select** command — Shift-click
  starts a multi-selection — while the touch sheet keeps **Select** because a finger has no Shift.
  The gesture is decided by `PointerEvent.pointerType`, never by the screen: a mouse drags after 5 px, a
  finger scrolls until it has pressed and held 350 ms within 10 px, which lifts the card
  (`src/domain/touchLift.ts`, `src/lib/useCardLift.ts`). While anything is in the air, cards on either
  flow are `pointer-events-none` so the cell beneath answers; the initiatives flow shows
  `cursor-grabbing` where it accepts the drop and `cursor-not-allowed` where it refuses — over empty
  space or over another card — with `data-drop-refusal` on the flow. Empty board surface keeps the
  default pointer; `cursor-grabbing` appears only once a pan is actually under way. A lifted card
  held at a flow's edge pages to the
  next column and at the board's top or bottom scrolls it (`src/lib/edgeScroll.ts`); while a card is
  in the air the scroll keeper stands down so transient drop gaps cannot move the view, then anchors
  again after the drop. Every route — drag,
  lift, the card menu's **Move to**, the panel's **Column** — ends in `moveCard`, so a limit, the reason
  dialog and the exit criteria of a forward move hold for all of them; moving backwards to an earlier
  stage is allowed.
- **Hierarchy is generic and structural.** A card has at most one parent (`setParent`
  enforces it). `depth` is derived — never add a `level` field. Because a parent is always an
  initiative, only an initiative has a **Breaks down into** section in Relationships; a card never
  breaks down into anything. The drawer's **Overview** pairs **Priority** with **Type** on a card
  and with **Category** on an initiative, each sharing the row beneath a full-width **Status**
  where there is no Column control; a **Parent** selector follows: a searchable dropdown over every
  applicable objective or initiative with what each is and where it lives (a card lists
  initiatives only, since a card cannot serve an objective); it names the current parent or
  objective, offers **No parent**, and is the one place a parent or objective is chosen.
- **The inbox is watched work plus notices addressed to the reader.** A watch is a subscription to an
  item after a position (`item_watch.since_seq`); a mention in a comment or description, an
  assignment and a removal are addressed to the named person directly, through
  `inbox_targets` on the same `outbound_events` row webhooks and the digest read. A direct notice
  needs no watch, is never duplicated when the reader also watches, and moves the same read cursor
  (`inbox_cursor`). Those rows say "you" — mentioned you in a comment/description, assigned you to
  the card, removed you from it — while a watcher's row keeps the neutral sentence. The demo derives
  the same rows from the item's history (`ItemLogEntry.assigneesAdded`, `assigneesRemoved`,
  `mentionsAdded`); no second notification history is stored. A person's own changes never appear
  in their inbox or unread count, whether watched or addressed to them directly — the server filters
  by `actor_id`, and the demo checks the history entry's `by`; events with no actor remain news.
- **The URL names only what the place needs.** Workspace-level places (`boards`, `today`, `files`,
  `admin`) never carry a board id; Workspace Home's plain reading is `/app` with no `view` or `board`
  query, while its category, label, band and Templates reading stay in the query. A refresh must
  keep the place instead of letting the server workspace adoption drop the view flags or relabel
  the URL to a board.
- **An item's identity is its `id`, and that is the app's own business.** Edges, placements, the
  log and the URL all point at it; no surface prints it. There is no derived *display reference*:
  a `USER6` numbered from an item's position changes when a card is added or a type changes, so it
  is a name that lies about being one — the words on the card are what a person reads and searches
  by.
- **Inline references in descriptions are context, not edges.** A card description may store `@`
  teammate tags and `#` card references as private markdown links whose target is `user:<id>` or
  `card:<id>` and whose label is the fallback name or title. Chips resolve the current name or
  title; a card chip draws a small card mark, the title and a status badge from the target's
  current derived stage (`statusStageOf`: the card's column, or an initiative's rollup), read live
  and never stored on the reference, with no badge when the target is gone; **Card mentions**
  (`Mentions` / `Mentioned by` in Relationships) and description tags in
  **My work** are derived from the descriptions — never a copied link table — and neither affects
  status, rollup, dependencies, WIP, blocking or flow metrics. Comments keep `@Name` plus their
  `mentions` ids, and may carry the same `card:` links for `#` issue references. The `#` picker in
  a description or comment opens on the symbol: an empty query offers only active cards on the
  board in view (other than the card being edited), and typing widens it to every matching active
  card across the workspace; archived cards are never offered. Escape closes it alone; `# ` at the
  start of a description line stays the heading shortcut. Search reads the chip labels, never the
  stored ids.
- **Issue types are labels + colour + an optional icon.** The icon is a key into the curated set
  (`src/domain/typeIcons.ts`), drawn beside the type's name in its colour in menus, or in the
  header strip's icon tone on a card face; it affects nothing derived. Columns come from a board's
  lane tree, never from the type. Never add a lifecycle to `IssueType`. A card type or initiative
  category never falls back to a plain colour dot: an absent or unknown icon draws its category
  default in the entry's colour — `DEFAULT_CARD_TYPE_ICON` (`square-check`, the **Card** glyph) for
  card types, and `DEFAULT_INITIATIVE_CATEGORY_ICON` (`rocket`, the **Launch** glyph) for initiative
  categories and the reserved Initiative type, through
  `typeIconKey`/`issueTypeIconKey`/`initiativeCategoryIconKey`, on every card face, Compact accent,
  menu, picker, filter, search and settings list. Tags keep their own `VocabularyMark` rule: a
  chosen icon in colour or the colour dot, never both; the built-in None stays bare, and a tag with
  no icon reserves no blank slot beside its name in drawer chips, summary tags or search results.
  `AppearancePicker` and `VocabularyAppearancePicker` put colour and icon in one combined popup
  behind the entry's own mark: eighteen colour presets plus **Default icon** for card types and
  initiative categories (clearing the custom icon returns to the default glyph) or **No icon** for
  tags, followed by every curated glyph. Choices apply immediately and keep the popup open; Escape,
  an outside press, or a scroll/resize outside the popup closes it without closing the settings
  dialog. Wheel or scrollbar movement inside the panel keeps it open, and the panel is sized to show
  its full content without a scrollbar at desktop heights (scrolling internally only in a short
  viewport). A footer **Done** button closes it and returns focus to the trigger. The same combined
  control sits in Board settings' Cards, Initiatives and Tags rows and creation forms, a template's
  category and new-type forms, and workflow headers in Edit layout.
- **Vocabulary colours come from one named palette.** `VOCABULARY_SWATCHES` is the shared set of
  eighteen presets — Sky, Violet, Rose, Amber, Emerald, Slate, Indigo, Teal, Pink, Lime, Orange,
  Cyan, Red, Yellow, Green, Blue, Purple and Fuchsia — offered for workflow marks, card types,
  initiative categories and tags; `nextUnusedColor` walks it. A colour is a value only and never derives
  status, rollup or metrics.
- **An initiative card has its own identity, distinct from a card.** A wide initiative card wears
  a rounded surface with a pale stacked sheet peeking below it, an uppercase **Initiative** label
  with a target glyph and a `done/total cards` pill with a layers glyph, then its title, parent
  lineage, progress pips, a discrete progress bar with one dash per delivery item and percentage, tags and avatar cluster. When it has a category, the category's soft-tint band sits above that row;
  with no category no type strip is drawn. Blocked keeps the rose surface and stack; Compact
  always wears an initiative accent slice — the category tint and icon when set, otherwise
  reserved indigo with a Target glyph — with a bottom stack cue; Mini keeps a 24×24 hit area with
  a smaller stacked tile and Target glyph (category-coloured when set) and its status dot
  top-right; Summary keeps the label, cards pill, title, discrete progress bar, percentage and
  bottom stack. Hovering an unselected wide initiative at Full or Summary lifts the card and its
  sheet as one stack: the sheet fans out slightly below the card, shares the raised shadow and
  deepens its border while the card takes the ordinary hover border; Compact deepens its bottom
  stack cue. Locked and inert cards do not answer hover. While a wide initiative is the current
  single selection, its stack is hidden so the selection frame sits on the card alone.
- **The built-in manual is a lazy modal wiki over the current screen.** `openManual()` dispatches
  `MANUAL_EVENT`; the top bar book button, telephone More menu, signed-in account menu and command
  palette ask by event so none of them imports the manual chunk. `src/domain/manual.ts` is the one
  source for groups, pages, image keys, `[[page|label]]` links and index search; every link resolves
  to an existing page. `src/components/Manual.tsx` renders the two-column window (grouped searchable
  index left, page with instructions/notes/images/shortcuts right) in a modal dialog with scrim,
  focus trap and Escape/Close focus return. Its text is one type step above the app scale (display
  page titles, title body copy, body notes/search/index, meta labels). Images come from `site/img` through
  the typed `MANUAL_IMAGES` map, stay on this origin, lazy-load per page and carry alt text and a
  caption. On a phone the index sits above the page without page overflow. Pages stay concrete and
  match current app controls; update them when a documented control changes.
- **Small state changes carry short, one-shot motion.** One shared curve
  (`cubic-bezier(0.22, 1, 0.36, 1)`) runs 120–300ms and no animation loops or bounces. A newly
  created card, option or initiative settles into its lane with a 180ms fade and 6px rise; only
  that item animates, never existing cards, a board opening or a filter change. Side drawers open
  instantly — they never animate over the board or push the page sideways; phone sheets rise from
  their foot over 180ms; floating menus and pickers rise 4px over 120ms; closes are instant.
  Becoming blocked reveals the callout with a 160ms fade/shift and warms the card wash once;
  becoming done settles the stamp and draws its check over 180ms. Progress segments glide width and
  colour over 300ms. `motion-*` classes live in `src/index.css` and use `backwards` fill so no
  finished entrance leaves a transform on a sheet that would trap fixed children. Card roots still
  carry no CSS transition; the reduced-motion rule makes every one of these changes instant.
- **A card's type is a 3px cap over a soft-tinted header strip.** `cardTypeColors` turns a type or
  category colour into a saturated `3px` cap, a pale tinted strip background, a `1px` hairline,
  and contrast-safe label and icon tones (the four seeded types match the Soft Tint + Cap guide
  tokens: sky, slate, rose and amber). The strip carries the `15px` icon and `11px` bold uppercase
  name on the left, wrapping rather than truncating. The strip is `24px` high at Full and `22px`
  at Summary, keeping Summary tighter while font, icon and badge sizes stay unchanged. On Full a card's right slot holds at most one
  status pill (`Blocked` in solid rose-600 or `Unowned` in amber-100/amber-300/amber-900, or the
  first warning) and one `20px` priority square with a border matching the header tint; any
  further warnings sit in a secondary row in the body. `Waiting on N` sits on the parent row in
  the body, never in the strip. Type None draws no cap or tint; a bare header row holds status
  marks when present, while a lone priority joins the title row at its top-right instead of
  leaving an empty strip above the title. Initiative categories and external dependency identities use the same cap and
  strip, while Compact embeds the card's coloured type icon — or an initiative's category icon or,
  when bare, its indigo Target — in a soft-tint left accent slice under its 4px cap (no words),
  and Mini is a colour tile for a card and a stacked Target tile for an initiative.
- **A blocked card wears the rose surface throughout with a stronger header.** Blocked SHALL keep
  the type cap, icon and label ink, while the whole card surface — card, body, footer and
  exit-criteria section — shifts to rose-50 (`#fff1f2` in light) and the header strip and blocker
  callout use the stronger rose-100 (`#ffe4e6` in light). Hairlines and the priority-square border
  are rose-200 (`#fecdd3`), the outer border is rose-300 (`#fda4af`), and the **BLOCKED** pill stays
  solid rose. The callout is `px-1.5 py-1` with a bold uppercase micro header and meta-step reason.
  A blocked Compact row takes the rose-50 surface and folds the blocked state into its left accent:
  a rose-200 slice with a rose-300 divider, a 4px `bg-solid-rose-700` cap and a `14px` rose-800 Ban
  glyph, replacing the type/category accent and its separate Blocked pill, while the type name stays in
  the reading. Its hover/focus reading gets a rose-300 border and a dedicated rose-100 Blocked
  callout under the title with the recorded reason when present; remaining findings stay in **Why
  it is marked**, never duplicating Blocked. Mini keeps its tile and rose marker, with a rose
  stack on a blocked initiative. No other warning pill is drawn on a blocked card.
- **Card faces keep tight spacing and 6px side insets.** Every card face uses `6px` left/right
  padding for its type or category header strip, Full and Summary body rows, footer, exit-criteria
  checklist, a plain Compact row (both sides, with its left accent replacing the leading inset
  where present) and an external dependency card body; a card's type label, priority marks, title
  and details align to that same edge. The Full card header strip is `24px` high and its body has
  `4px` top/bottom padding and a `2px` vertical gap: title (`text-title` semibold), parent lineage
  with the right-aligned dependency pill, blocker callout (`px-1.5 py-1`), secondary warnings, and
  a meta row with tags and sub-task progress at the left. Its footer is a white hairline band
  (`border-t border-slate-100`, `px-1.5 py-0.5`) with due date, lane age and Done on the left, and
  the external link chip and `24px` assignee avatars at `gap-1` (4px, never overlapping) on the
  right; the footer is drawn when it holds people alone too, while a meta row holding only tags or
  progress draws no empty band. A selected card wears one continuous indigo outline above its
  header and footer with a faint indigo wash and a deeper shadow, with the 3px cap beneath taking
  the frame's indigo so no type-colour sliver shows; there is no inner surface hairline or corner
  seam, selection adds no check marker or other element to the header strip, and the frame stays
  inside the card so a column edge cannot clip it. A selected card keeps that frame as its focus
  indicator when keyboard focus returns to it, with no second ring; an unselected wide initiative
  draws its focus ring on the rounded card face rather than a square around the outer wrapper. A
  selected wide initiative hides its stack so no sheet hangs below or tints its rounded corners. The tickable exit-criteria checklist stays below the footer with
  `px-1.5 pb-0.5 pt-0.5` padding and a `py-px` row. At Full a **Links (N)** section sits below the
  exit-criteria checklist with the same `px-1.5` inset: **Depends on** (must finish first, amber
  accent) then **Waiting on this** (waiting on this card, indigo accent), listing only open links;
  closed/satisfied links stay in the drawer and the section disappears when none are open. Each
  row is a button naming the linked item and its stage pill plus a rose **Blocked** badge and rose
  row edge when the linked item is marked blocked, with no away-arrow icon and no native `title`;
  hovering a row opens a rich preview of the linked card (title, blocked reason, priority, type or
  category, people, deadline, tags, status, board and column) that closes on leave or scroll.
  Pressing a row opens that item in the side drawer on the current board without opening or
  dragging the source card (an off-board item keeps its notice), rows are disabled when the card
  is locked, read-only or inert, and archived targets stay in the drawer. The boundary workflow renders external dependencies as compact summary rows in their
  stage columns at every board detail level, never full card chrome or a Mini hover tile. Blocked cards take the same rose-50
  section and rose-100 rows. Summary's title row uses `4px` top and bottom
  padding so the title sits higher between the header and footer; a wide initiative's Summary
  title row uses `4px` top padding so the selected inset frame clears its label, and its title
  sits `4px` below the Initiative label, while the Summary footer band uses `4px` top and
  bottom padding and is drawn only when it holds a due date, exit criteria or people, so a bare
  Summary ends at its title row with no empty band. Wide initiative cards use the same tight body,
  header and footer spacing and keep their tags and people in the footer band beneath the progress
  reading. The drawer's own utility-row type chip is separate and stays.
- **A board's lanes are recursive trees, one per flow.** A flow is a record (`BoardFlow`) — id,
  board, kind, name, order — and a lane names its flow (`flowId`). A board has **exactly one
  initiatives flow** and **one or more cards flows**; a lane belongs to exactly one of them. A
  leaf lane is a cell; a container arranges children in columns or rows; any cell can be split.
  Board-design actions (`splitLane`, `addLane`, `removeLane`) mutate one tree and are surfaced
  only in **edit mode**. On every editable lane header those controls are just two, **Layout
  options** then **Column properties**: Layout options opens a menu holding every structural
  action the lane allows (split, add, flip, move, insert, duplicate, remove), with Remove lane in
  the danger treatment, and Column properties opens the lane's settings popover (name, WIP limit
  and Kind on one row, policy, exit criteria), with the kind options simply **Active** and
  **Queue**. Cards flows, the initiatives flow and the template editor share
  that one component; edit-mode headers keep the read-mode height and centring. A top-level
  column name is `text-body` in capitals, a step above the `text-meta` sub-columns; workflow
  headers use `text-title`, clearly above the top-level columns. **A workflow row
  with columns beyond its edge shows a soft edge fade scrim and vertically centered round chevron
  signal on that side** (`FlowScrollHint`, per row, pointer-transparent, hidden on handheld where
  the header strip names every column).
  **A cards-flow lane may be marked Queue or Active** (`Lane.kind`) in its
  lane settings — a label only: an unmarked lane takes its stage default (Queue in Committed,
  Active in In Progress and Done), splits inherit the nearest marked ancestor's mark as
  stage inherits — no copy is stamped on split children — the initiatives and discovery flows
  offer none, template
  lanes carry the same mark through the same popover, and a move stamps the kind it landed in
  (`toLaneKind`, beside the stage) so re-marking a lane never rewrites the flow history the metrics
  are read from. **Removing an empty cards lane or initiatives cell in Edit layout takes effect at
  once, with no confirmation dialog** (template removal is immediate too). **A cards lane is removed
  only when nothing sits in it**, and removing one moves no card: a split whose survivor holds cards
  is left as a split of one rather than folded over them. A folded lane wears the stage or WIP
  accent: a column becomes a rounded vertical rail inset from its parent; a row sub-lane becomes the
  same inset rounded strip laid horizontally, with all four borders and its count to the right of
  its name. The last open row grows so a folded last row sits at the bottom with the same inset.
  Both keep their expand control and hide what sits below.
  The initiatives flow keeps its own rule —
  a cell retires with its initiatives moved beside it, recorded — because an initiative is
  *arranged*, not worked. Flows are independent and a subtree never mixes them, so every walk
  stays inside its own flow — which is why `rootLane`, `topLevelLanes` and `leafLanes` take a
  **flow id** as a required argument, never a kind and never a default (the compiler finds the
  sites that would otherwise silently reach one flow and hide another).
- **Flows, not kinds.** The **cards** flows are the team's own: their column names, splits, WIP
  limits, name and order, reworked whenever they like. The **initiatives** flow is the external
  representation management reads: typed sections and the cells initiatives are arranged in, one
  per board, never reordered or removed; on a **team** board the team may rename it, while a
  coordination board keeps the standard heading. Each flow may also carry an optional colour
  (`BoardFlow.color`) and curated icon (`BoardFlow.icon`): the header draws its chosen icon or the
  kind's default (`flowIconKey`: Card check-square for a cards flow, Launch rocket for an initiatives
  flow) in that colour, never a dot, and neither affects the work. In Edit layout an editable flow's
  existing mark and name are one control (`FlowAppearancePicker` with `name`/`onRename`): a single
  persistent dashed indigo outline, soft tint and pencil cue — never hover-only — deepen on
  hover/focus. Pressing it opens one combined popup holding the Name field, the eighteen colour
  presets and icon choices; there is no separate rename button or second icon trigger beside the
  title. Name commits on Enter/blur, colours and icons apply immediately, and the popup stays open
  until Escape, an outside press, or a scroll/resize outside it closes it; wheel or scrollbar
  movement inside keeps it open, the fitted panel needs no scrollbar at desktop heights, and its
  footer **Done** button closes it and returns focus to the control.
  Fixed-name bands (program standard headings and linked bands) use only the mark as an appearance trigger, with no Name field. A
  header mark sits in a 20px slot with
  a 16px glyph at 2.35 stroke (the boundary's chain-link at 15px, same stroke) so it carries the
  title's weight. Templates carry both with the flow.
  Neither is a copy of the other and nothing is
  entered twice — an initiative's *section* is derived from the work below — so a team can
  reshape its board on Tuesday and the portfolio is still correct on Wednesday. A card is in
  exactly one flow (one placement per board), so a move between cards flows is a move, and the
  target flow's WIP applies.
- **Three typed top-level columns, per flow, fixed by the flow family.** Discovery flows carry
  `ideas | explore | readyToCommit` (Ideas / Explore / Ready to commit); delivery flows carry
  `committed | inProgress | done` (Committed / In Progress / Done). Legacy `backlog` /
  `notStarted` tokens remain readable only through migration and old move logs. These columns
  are fixed — `addLane`/`removeLane` on the root and `setLaneOrientation` on the root are
  no-ops; refinement happens by **splitting**, and descendants inherit the stage via
  `effectiveStage`. A leaf's delivery status comes from its column's stage, which makes status
  roll up the hierarchy. A board that needs two *done* states (accepted vs released) splits Done
  into cells; it does not add a column.
- **Discovery is board-contained and delivery readings ignore it.** Every Team and Program board
  owns exactly one standard discovery flow (`createDiscoveryFlow`), including boards created,
  imported, duplicated or seeded; portfolios have none, and templates carry only delivery flows.
  The Discovery view works that flow (`view=discovery`), the Delivery view is the existing
  `view=board`, and End-to-end (`view=end-to-end`) is read-only; phone view access shares
  `boardViews`. Options reuse the existing card types or None (default), never the reserved
  Initiative type or initiative categories until committed to Initiatives. Discovery options have
  no dependency links in either direction and no parent: type and tags organize them until
  commitment. `parentRefusal`/`canSetParent` refuse an option as child or parent, the card menu
  disables **Set parent** and **Remove parent**, the drawer omits **Parent** and **Dependencies**,
  and the parent and dependency pickers exclude options. The pure `commitOption`
  rule (`src/domain/commit.ts`) is the only crossing: it requires Ready to commit, checks exit
  criteria and the target Cards flow's WIP policy, rewrites the one existing placement, logs the
  crossing, and on Initiatives applies the reserved type while recording the old type. Every own
  delivery flow is an open target (Program: Initiatives only); `moveCard` refuses both directions
  across the boundary. Filing an option from any discovery stage records Discarded and keeps its
  placement; a single option's file action is **Discard** — never **Cancel** or **Archive** — and it
  goes to the Archive recorded as Discarded with any optional reason; the bulk bar's **Delete**
  (and multi-select card menu) can still permanently delete selected options after confirmation;
  Archive
  restores it to its previous cell (or the stage's first cell when removed) and no automatic rule
  ever files it. On a delivery board, filing unfinished work is **Cancel**: the action asks the same
  optional reason, records **Cancelled** in the item's history and the Archive, and restoring puts
  it back in its cell; completed work is **Archived** as **Completed**. The Discovery view wears a warm neutral dot-grid scratchpad
  canvas, a warm parchment sub-nav bar with a 2px warm-stone bottom stripe and warm ink, deeper
  discovery column washes/300-step headers/
  400–500-step dashed borders, and the same standard amber **At limit** and rose **Over WIP limit**
  warning treatment as Delivery, plus
  a per-card **Send to Delivery** arrow action to the right of each Ready to commit option that
  sends that option; the Discovery bulk bar moves options within discovery, never offers roll-up or
  board moves, and sends a selection together when every option is in Ready to commit, through
  **Send to Delivery**; switching between Discovery and Delivery slides and fades the entering
  board in directionally (Delivery from the right, Discovery from the left, 240ms; reduced-motion
  makes it instant), while other view changes do not animate; its sub-nav carries the same controls as Delivery — level of detail,
  Connections, Activity, Filters (narrowing and counting discovery options), Edit layout and Board
  settings — with the same handheld sheet, and Activity and Filters keep the standard quiet
  slate/indigo control chrome rather than the warm Discovery active fill; Delivery keeps its flat
  ground, solid frames and rose breach. Delivery rollup/status, timeline (rows, markers, tray and
  counts), Planning, Flow (including Program linked workflows and lead/cycle/efficiency clocks)
  and Dashboard/health (rows, attention, warning inputs) use `isDeliveryWorkStage` / the delivery
  predicates and ignore discovery work entirely. The Work map keeps its delivery initiative nodes
  and connections to live delivery work only, but groups people assigned to live discovery options
  into one larger amber dashed **Discovery** group node — never one node per option and never an
  option title on the map, list card or overview — in Map, as the full-width first List card, and
  in the overview; its selectable-people inspector breaks the group's live options down beneath
  each assigned person, with unassigned options gathered under **Unassigned**, while a person's own
  inspector shows Discovery as one row with the live option count. Discovery options keep only explicit, relational and user-entered-date warnings — **Blocked**, waiting,
  due dates, **Due before target**, late sub-tasks and **Late start** — and never draw delivery
  aging (`Nd in lane`/`Stale`) or **Unowned**.
- **The Work map is a read-only derived reading on team and program boards, never on a portfolio.**
  A team board's Work map shows its live initiatives, the people on their cards, one Discovery
  group, and live upstream cross-team dependency chains as solid red/rose external dependency nodes carrying
  work title, team, stage and assignees or **Unassigned** (distinct from amber Discovery), with a
  read-only inspector for team, owner, description, priority, dates, blocked reason, external link,
  **Waits on** and **Required by**, and open actions for the blocker and related work; same-board,
  finished or archived blockers are excluded and cycles stop. A program board's Work map is
  team-level: its own initiatives, contributing team boards and solid rose team-to-team dependency
  edges (dashes stay reserved for Discovery), with no
  people, assignees or person nodes in map, list or inspector; a team inspector groups repeated
  dependency edges between the same two teams per direction into one counted row, and selecting it
  opens one inspector for the team pair split into a section per direction, with each direction's
  program initiatives, waiting items and the Depends on items they wait for; each unordered team pair draws one red
  connection carrying one clickable **Dependencies** node whose combined count is the unique
  item-to-item dependency links across both directions (never copies per nested program
  initiative), kept clear of the cards around it, and opens the same inspector without naming a
  direction on the map; team inspector row counts use the same unique-link count; each work item
  opens in the normal drawer. Dependency edges carry a small chevron arrowhead at the target end —
  team external dependencies point at the blocker waited on, and program team dependencies point at
  the team depended on; a program team pair with dependencies both ways keeps its one connection
  and carries arrowheads at both ends, while program contribution edges and person-to-initiative
  and person-to-Discovery membership lines stay plain. The **Depends on** legend entry repeats an
  arrow cue (never **Contributes**), and arrowheads follow their line's active/dim state while
  staying decorative. Work map open actions switch the card drawer to another item,
  clicking the same action again dismisses it, and clicking elsewhere in the Work map dismisses
  it while leaving the map and selection in place. Work map selection and drawer changes happen
  together on click, never on pointer-down. Nothing on either map writes work.
- **At Mini on a wide window the top-level columns share the board width equally.** The cards
  flows, discovery flow, initiatives flow and dependency workflow use `minmax(max-content, 1fr)`
  tracks at Mini, so every delivery flow's Committed / In Progress / Done columns line up down the board and tiles
  wrap inside them. Each keeps its full header name, count and controls and at least the Mini leaf
  floor; a long header widens its column and the flow scrolls sideways; a handheld screen keeps
  Mini's side-by-side columns. A Mini container's body is `contain: inline-size`, so nested splits
  divide the top-level column by their side-by-side leaf shares and can never widen it past its
  stage share; their secondary queue/info controls wait so nested names stay whole. Mini keeps its
  tile leaf floor and Compact, Summary and Full share one 280px floor (`LEAF_MIN_WIDTH` in
  `src/domain/boardDetail.ts`: Mini 112, Compact/Summary/Full 280) so changing card detail never
  reflows column widths. The board scroller reserves its vertical scrollbar gutter
  (`[scrollbar-gutter:stable]`) so showing or hiding the scrollbar never changes column width
  either. At Compact, Summary
  and Full root tracks count **side-by-side** leaf columns (`widthUnitsUnder`): a split into columns
  sums its cells, a split into rows takes its widest row, and the columns fill 100% of the board
  when their floors fit — stacked rows must never add up into a giant column or wrap the board past
  the window. Nested splits share a parent cell by those width units and carry their own leaf
  floors plus gaps (`minWidthUnder`), so a split inside a split never squeezes or clips its child
  columns. At those levels a folded sub-lane gives its width back: a folded column or subcolumn
  contributes only its rail, not a leaf unit, and a folded row does not set its parent's width —
  the widest open row does — so the parent narrows and the freed width goes to the other columns.
  Expanding restores the share; at Mini on a wide window the top-level stage columns keep
  their equal shares. The Connections overlay caches each card’s layout box in content coordinates
  plus its inner scroll ancestors (`ConnectionsLinks`), then repaints paths in one
  `requestAnimationFrame` from a capture scroll listener instead of re-measuring the board; every
  rendered edge stays drawn as its endpoints scroll, clipped only at the board content bounds.
- **The initiatives flow.** A typed column of the **initiatives** flow is a **section** of a
  board's initiatives flow and its leaves are its **cells**. An initiative's section is
  *derived* — `rollupOf` picks the section whose stage matches its bucket — while its cell is
  *arranged*: `Placement.laneId`, falling back to the section's first cell when that placement
  is stale (`initiativeCellOf`). So splitting a **section** gives initiatives cells to arrange
  within, but a move can never cross a section (`moveInitiative` refuses it). Splitting a cards
  column does none of this — the flows are independent — and `moveInitiative`/`moveCard` each
  refuse the other kind's lanes. Lane editing is surfaced in the initiatives flow too, because a
  program board has no cards flow to edit from.
- **Rollup reads delivery leaves only, and never claims completion early.** All delivery leaves
  done → `done`; anything under way → `inProgress`; otherwise committed (or no delivery leaves
  → `committed`). Discovery options below an initiative never enter its delivery rollup or
  percentage. Legacy four-stage fixtures retain their historical Backlog reading through the
  compatibility branch only. `Rollup.percent` is the done delivery leaves over all delivery
  leaves below an item; counts stay beside it, and `uncommittedBelow` is zero for new-family
  work.
- **An initiative has no estimate.** Its size is the sum of the sizes of the items below it, and
  the field is refused for one the way a category is refused for a card — a card keeps its estimate.
  The health rules that read an initiative's own numbers therefore lose their input: the size
  warning is gone, the date warning (`outlasted`) stays.
- **Board settings is one stable-size tabbed dialog.** Its width and height stay fixed across tabs
  (content scrolls inside), so switching tabs never moves the window. Team and program boards show
  **General**, **Cards**, **Initiatives**, **Tags**; team boards add a rarely used **Export** tab,
  program boards add **Boards**, and a portfolio shows only **General**. Card types live on Cards and
  initiative categories on Initiatives. **WIP limit enforcement** is offered on General only for
  **team** boards: a program board makes no cards flow of its own and each linked cards band
  follows its owning board's policy, so its settings omit the control and `setBoardWipEnforcement`
  refuses a non-team board; a program keeps its template, while a portfolio keeps its identity.
- **A blocked item states itself once in the drawer.** A rose `data-blocked-callout` under the
  title carries **Blocked**, the blocker reason when recorded, and **Unblock** while editable,
  staying above the tabs on every tab; the warning summary counts and lists only the remaining
  findings, never a duplicate **Blocked** row. A card's **Waiting on** warning lists its open
  dependency items as selectable rows with their stage and a rose **Blocked** marker; the
  **Depends on** group in Relationships marks a blocked linked item in place on its one row
  (pale rose surface, rose **Blocked** badge, reason in the title) with no separate notice row.
  Without a reason there is no empty line; archived items draw neither callout nor warnings. The drawer header is two rows: the utility row holds the
  type chip when present beside watch, **Connections**, **More** and Close, and the title row holds
  the heading with **Mark blocked** beside it; the title is a wrapping, auto-growing field rather
  than a clipped single line, and an untyped card never reserves a blank band for a type chip.
  Title and description save live but offer explicit finish controls while focused: a **Done**
  button beside the title (also Enter) and one at the right of the description toolbar (also
  Ctrl/Cmd+Enter), which blur the field and let its one history entry settle. A
  card that lives on another board, or is opened away from any board, carries a full-width
  `data-panel-offboard` notice under the title on every tab: a bold line names its board, short
  detail copy (`data-panel-offboard-detail`) adapts to its context via `offBoardContext` — shown
  here in a linked workflow on the current program, shown here as an external dependency, not
  shown on the current board, or opened away from a board — never "Viewed from". A card whose own
  board differs from the board in front of the reader (`offOwnBoard`) is **read-only** in the
  drawer until opened on its own board: the fieldset, Mark blocked, More, the comment composer and
  card edits are closed, no lease is taken, the notice carries `data-panel-offboard-readonly` and a
  lock badge (`data-panel-offboard-lock`, with a lock icon and **Read-only**) and its detail says
  **Open it on <board> to edit.**, and its **Connections** button is disabled
  with a title naming that board (a board's own Connections lens still draws across its rendered
  cards, including linked workflows). Away from a board with the card's own board still the
  selected one, the card stays editable with the existing copy and its **Connections** action
  opens the board with the drawer open; on the selected board's **Timeline** no off-board notice
  is shown at all, and the card stays editable. `data-panel-offboard-open` is the only Open on action,
  with an external-link icon. No board chip or Open on board button sits beside the type. On its
  own board the **Connections** action scopes the lens in place rather than switching boards. The
  **Connections** button is also disabled (with `title` saying the
  item has no connections) when `itemHasConnections` finds no decomposition or dependency edge
  touching the item anywhere in the workspace; attribution and mentions do not count as
  connections. Every drawer warning box — a card's, a parent-initiative's and an initiative's —
  stacks each warning as a pill above its explanation with a subtle `border-amber-200/70` divider
  and `pt-2` between rows, so every pill and reason share one left edge and long labels never crowd
  the copy; the reason wraps (`min-w-0 break-words leading-relaxed`) and named references wrap
  inside the box without widening it. An initiative warning lists its affected cards beneath the
  reason without a chip strip or an expand control, so its reasons stay readable when the drawer
  is read-only. No warning box draws its own **Open on the board** link — the off-board notice is
  the one board link, and the drawer's scroll region keeps its stable scrollbar gutter. Warning
  chips, priority marks,
  tags, due chips and other controls are `select-none` — the global base rule makes buttons and
  summaries unselectable too — while fields, card prose and the drawer body's copyable text keep
  `select-text`.
- **A drawer field with several controls is a plain group, and a chip is removed only by its remove
  control.** **People**, **Tags** and **External link** are `Field bare` groups, never `<label>`
  wrappers that forward a press: pressing a tag or person chip's name, icon or background leaves it
  in place, only its own X removes it, and pressing the External link caption or its empty space
  neither focuses an input nor invokes the clear control.
- **A due date is one day and a promise; the target dates are the plan.** `Item.dueDate` is the
  single day a reader holds the work to, and the one "overdue" speaks about (the filters, the
  card chip, My work, the dashboard). `targetStartDate`/`targetEndDate` stay the window a management
  surface reads — never aliased to the due date, and the health rule `outlasted` still compares the
  windows. Both are optional and **both are allowed on an initiative**: the no-estimate rule is
  about size, not deadlines. A due date affects nothing derived — not status, rollup, WIP or a
  dependency — so it is stored, and the overdue/soon reading is derived on every render
  (`src/domain/due.ts`, `DUE_SOON_DAYS`) and never written down. Overview pairs **Target start**
  and **Target end** on one two-column row; its **Due** row spans both columns with the label and
  explanation left, the date and due/overdue chip in the right column under **Target end**, and
  stacks on a phone. Target start, target end and due date accept only real `YYYY-MM-DD` days in the supported 1900–2100 range or
  empty. Both target dates present must satisfy `targetStartDate <= targetEndDate` — equal days
  are a one-day plan and either side alone is open-ended — refused in `setItemFields`, the bulk
  target setters (which refuse the whole selection atomically), `createItem`/`updateItem` and the
  workspace item route, with inline messages in the drawer, bulk bar and card menu and `422` from
  the API; legacy stored target strings stay readable until a target date changes. A promise
  before the plan is never refused: `dueBeforeTarget` warns as **Due before target**, naming the
  planned start when the due date precedes both target dates and the planned finish (or only
  target date) otherwise, shared by the drawer, health and timeline.
- **The timeline's scale, filters and dependency layer are readings over its layout.**
  `timelineScale.ts` owns semantic scales (Day/Week/Month/Quarter/Year), per-scale day widths,
  adaptive header bands/grid boundaries and Fit; the selected scale lives in the URL as `scale`
  and legacy `zoom` links map to a valid scale. `timelineFilter.ts` narrows decorated swimlane
  inputs before layout, computes per-choice facet counts, groups by hierarchy/board/primary
  owner/stage/priority (synthetic `isGroup` headings keep the caller's group order), sorts within
  groups (start, end, title, priority or manual order — manual rows reorder within their group by
  up/down buttons, Alt+↑/↓ on the row name and a drag grip; reordering is view state only) and
  toggles optional label columns (`dates`, `board`, `type`, `status`, `owner`, `progress`; dates,
  board, type, status and progress are the default).
  `timelineDependencies.ts` draws existing wait-for `ItemLink`s between visible bars; a date
  conflict is dependent target start before blocker target finish, while due dates are promises
  and never constraints. Grouping, scale, sort, filters, columns and dependency visibility live in
  the URL (`scale`, `tlgroup`, `tlsort`, `tlq`, `tlowner`, `tlboard`, `tlstage`, `tlpriority`,
  `tltype`, `tlcategory`, `tltag`, `tlwarn`, `tldone`, `tldeps`, `tlconflict`, `tlcritical`, `tlweekdays`, `tlcolor`,
  `tlcols`, `tlopen`, `tlclosed`, `tlorder`); local saved views carry the same reading including
  group expansion and manual order, and live under
  `kanbantoolkit-timeline-views-v1` in this browser only (`parseTimelineSavedViews` skips corrupt
  entries). The colour lens (stage default, health, owner, board) paints bars and carries a legend,
  never deriving status; the stage lens uses `STAGE_BAR`, the board root columns' own header tints
  and dark ink (theme-aware CSS colour variables), not darkened chips, and the frozen-column stage
  dots share the same fill and border as the Stage legend swatch. The dependency toggle and
  its sequence-clear/dates-overlap legend sit together in the reading toolbar (`data-timeline-
  dependency-control`), away from the Today and scale controls; the legend grows to the left of the
  toggle so the button keeps the same position whether the legend is shown or hidden. The toggle
  SHALL show a count of dependency lines currently drawable and be disabled, with no legend, when
  that count is zero. Conflicts-only narrows the dependency layer; dependencies with collapsed or
  off-screen endpoints simply follow the visible layer with no hidden-dependency control, notice
  or secondary menu, and it is still the one wait-for `ItemLink` truth. The dependency
  layer, filters and saved views never write work; Phase 2 adds the write path. Timeline label
  rows are 76px high and keep their metadata inline on the title line, with no third metadata row
  below the date fields: the stage dot carries status (tooltip and accessible name), a compact
  coloured type/category mark names the work, an off-board child names its board, owner appears
  when that column is on, an amber warning mark whose tooltip and screen-reader text say **due
  before target** marks an early promise, and a swimlane shows dated, undated and archived counts
  (with the undated jump control) beside its title. The frozen column keeps a card from repeating
  the board being read, shows progress only on initiatives, and leaves the child range in the
  tooltip.
  A single-day target reads as its day without a **Milestone** label, and due-only stays **Due**.
  Timeline is offered on Team and Program boards only, not Portfolio.
- **The timeline edits dates inline on its rows and keeps drag and link authoring off.** Every
  dated label row shows `TimelineInlineDates` controls for **Target start**, **Target end** and
  **Due date**; same-row edits save immediately through the validated `timelineSchedule.ts` /
  `setSchedule` seam, invalid windows show a reason and leave stored dates unchanged, and a stored
  out-of-range date is treated as undated so it cannot freeze the axis; read-only or locked fields
  are disabled. **Items with no dates** is a bottom Timeline section of
  rows with the same fields, committing the row's changes together when focus leaves. No date
  popup appears on the main Timeline; a narrow phone column keeps the compact `TimelineDateEditor`
  sheet opened by tapping a bar. The side drawer opens deliberately from a label title, a
  bar/marker click or an undated row title — never from editing a date field or clicking row
  background. There are no hover link/calendar actions, resize handles, drag scheduling, keyboard
  date nudging, bar selection, undo/redo, cascade controls or link authoring. Dependency lines
  remain visible and selectable for their detail, with no timeline edit action. A **Marks** legend
  describes target windows, single-day targets, due dates and the dashed rolled-up-from-children
  mark; derived rows keep that explanation in their tooltip. The frozen column shows stage dots
  matching the Stage legend's fill and border, aligns top-level initiative headings whether or
  not they have expandable children, and offers a subtle focus control on every row with a bar
  that centres it in the chart with no floating edge pills; clicking a label title opens its
  drawer while the date fields edit inline, pressing another label title keeps the open drawer
  until the click lands, and the undated count highlights that lane's items in the **Items with no dates** section
  (which lists wholly undated roots and every undated descendant with title, issue type, parent,
  status and the same inline date fields even while folded), scrolls the first into view and
  focuses its first date field; selecting an item's row moves the outline to that row alone. A lane
  with one undated item selects and opens that row's drawer when its count is pressed; a
  multi-item lane highlights its rows and dismisses any drawer showing another item. A
  single-day target reads as its day without a **Milestone** label, and due-only stays **Due**;
  derived rows keep their explanation in the tooltip, not a visible "from children" note, and a
  due-before-target row uses the inline amber warning mark rather than a separate metadata line. **Critical path and float are derived readings**:
  `timelineScheduling.ts` runs a pure forward/backward pass over target windows and wait-for links —
  inclusive calendar days, a single-day point's next-day boundary, due dates ignored, cycles
  refused, missing dates and incomplete links reported — never writing work. The critical lens
  (`tlcritical`) paints critical bars/links rose, draws dashed float for non-critical bars and
  explains missing data; **Exclude weekends from scheduling** (`tlweekdays`) switches the
  critical-path pass to working-day arithmetic without hiding calendar columns. **Expand all**
  and **Collapse all** sit in the frozen column below the Initiative header and above the rows
  (with an aligned spacer on the axis) and set every visible initiative group with children —
  including synthetic grouping headings — open or folded and update every chevron; each is
  disabled when there is nothing to change, and explicit group choices live in the URL (`tlopen`,
  `tlclosed`) and saved views. `timelineExport.ts` writes the read-only CSV of filtered visible
  rows with the chosen label columns and escaped cells; **Copy link** copies the canonical
  complete reading URL. Timeline is offered on Team and Program boards only, not Portfolio.
- **Board actions live in the board's secondary bar.** On wide windows, **New card**, **New
  initiative** and a **Board** menu holding **Edit layout** then **Board settings** (with
  **Save**/**Cancel** in place of the menu during Edit layout) sit in the board's secondary bar
  (`BoardActions.tsx`, inside `BoardView`), keeping their visible words. The top bar holds the
  board switcher, the segmented **Discovery**/**Delivery** toggle, a **Views** menu for the
  secondary views (Analyze: Dashboard, Timeline, Planning, Flow; Explore: Work map, Archive,
  Search; a single secondary view such as portfolio Search stays direct) and global tools — inbox,
  workspace search, shortcuts, appearance and account — so `useBarWords` sheds only view labels
  when the row is tight. The Views trigger names the active secondary view (or **Views**), opens a
  `Board views` menu of `menuitemradio` items, closes on Escape, outside press, scroll or resize,
  and supports arrow-key focus; each choice shows its view's own colour on the icon and the active
  choice wears that view's colour tint rather than a shared indigo. On a Team or Program board, **Discovery** and **Delivery** sit
  together inside one segmented toggle (the Primary board views group) ahead of **Views**, so the
  board's two working surfaces read as a related pair. A short-wide window keeps the same board
  actions in its one-row secondary bar; the phone top bar keeps **New** and **More**, including
  Board settings and Edit board. Appearance stays in the top bar among its right-hand actions,
  after Keyboard shortcuts where shown. The secondary bar never wraps: when a side drawer narrows
  the board, Detail (on a board that has the dial) becomes a button and the reading/design
  controls fall back to icons with their tooltips and names, while the create buttons keep their
  words. The **Card** and **Initiative** create actions lead with a prominent `14px` plus at a
  `2.5` stroke as the add cue; the words **Card** and **Initiative** name what is being added,
  with no separate subject glyph. Create and design actions share the same 24px height as Activity,
  Connections and Filters. Embedded **Add card**, **Add option** and **Add initiative** footers and
  the secondary/Discovery create actions carry `data-board-add`; they keep an open side drawer and
  act on click only, never on mouse down. Every new card, option or initiative opens in the drawer
  with its Title field focused and placeholder selected; a replaced panel's return-focus cleanup
  must not steal that focus. A program board keeps the team secondary-bar order — Detail and
  Connections first, then design actions at the right. A portfolio board omits **Connections**
  everywhere (bar, handheld actions and card drawer), draws no connections between initiatives,
  and omits the **Detail** dial and its compact button on every width — its objective inspector has
  one fixed reading — keeping **Edit objectives**, **Periods** where offered and the **Board**
  menu in that order. On team and program boards that compact Detail button opens an anchored
  popover menu on a wide window and the existing sheet on a phone. There is no board-wide Archive
  done control on any board or sheet: a cards flow’s top-level Done column header offers **Archive
  done** for the live cards in that one flow’s column subtree, and an item is also archived,
  cancelled or discarded from its own menu. Finished work never files itself; the week-long
  automatic filing is gone, and there is no age setting.
  When a card filter is active on a team board and the filter drawer is closed, a floating notice
  over the board reads **Filters active**, states how many cards are shown out of the board's live
  cards (and how many are dimmed in Dim mode), and offers **Clear filters** — the same count as the
  filter drawer's active-filter bar; it hides while that drawer is open so the count is said once.
  The **Filters** control carries no count badge; the drawer's active-filter bar and closed-drawer
  notice carry the counts. With no filter active the drawer shows no card-count summary. When any
  filter is active, an active-filter bar is pinned in the drawer header above the scrolling body,
  naming the matching saved view (or **Filters active**), stating the matched count (and dimmed
  count in Dim mode), and offering **Clear filters**, so context stays visible while scrolling.
  In Dim mode non-matching cards stay in their lanes as context only: they cannot be opened,
  dragged, selected, focused, right-clicked, hover-previewed or ticked until cleared.
- **Quick filters are additive facets, shared by the drawer and Search.** `QuickFilterChips`
  renders **My items**, **Urgent**, **Blocked**, **Due soon** and **Unassigned** in one labelled
  group. Each toggles only its corresponding `CardFilters` facet (`assigneeIds` for the current
  person, `urgent` in `priorities`, `blocked`, `dueSoon`, `unassigned`) through
  `toggleQuickFilter` in `src/domain/filters.ts`; every other filter stays active, including the
  union of picked people and Unassigned. **My items** requires `meUserId`: with no current person
  the chip is disabled and a hint says to set who you are. The drawer places the group near the
  top and Search puts the same chips in the filter block inside its folded controls on a phone.
- **Board reading choices are per-board view state, not facts about work.** `src/domain/boardView.ts`
  owns the pure sort, grouping and density choices; `boardDetail` already owns the level.
  `boardSort`, `boardGrouping`, `boardDensity` are persisted per-board maps beside `boardDetail`
  (missing = Manual order, No grouping, Comfortable; `filterDisplay` stays global and transient at
  Default Dim). The **View** section of the Card filters drawer offers **Card detail** (disabled in
  Edit layout, which draws Full), **Sort cards** (Manual order, Priority, Due date, Recently
  updated, Newest created, Title), **Group cards** (No grouping, Priority, Card type) and
  **Density** (Comfortable, Compact). `arrangeCards` orders and sections cards inside each lane at
  render time: priority/date sorts put unprioritised/undated cards last, ties keep lane order;
  priority groups run Urgent, High, Medium, Low, No priority, type groups follow workspace type
  order with unknown types last. `DropColumn` draws section headings with counts (`data-card-group`)
  and keeps drag/drop and opening working; sorting/grouping never changes placements, rank, rollup,
  WIP, exit criteria, dependencies or warnings. Compact density rides `data-board-density` on the
  board surface and tightens the existing spacing tokens in `src/index.css` without touching fields
  or derived state.
- **Saved views remember the whole reading.** `SavedFilter` (aliased `SavedView`) keeps its filters,
  board scope and optional legacy absence, and now also stores `detail`, `sort`, `grouping`,
  `density` and `filterDisplay` when saved or updated. `sameSavedView` requires matching filters and
  matches the layout only for fields the entry carries, so a legacy filter-only entry stays active
  under any layout and applying it leaves current reading choices alone; new entries carry all
  fields and applying one restores every choice. `PERSIST_VERSION` is 47; migration sanitises the
  maps and strips unknown layout values from old saved entries without dropping them. In the
  drawer and Search, saved rows are **Saved views** with the same `SavedFiltersSection`: apply a
  row (check + **Active** when filters and carried layout match), **Update saved view** replaces
  filters/text/layout in place keeping name/id/board, **Delete saved view** confirms with the same
  words (deleting the active view clears active filters; an inactive one leaves them), and every
  row shows its own matching count independent of live filters and reading choices. **Save current
  view** reveals **Name this view**, with Save/Cancel, only when a filter is active.
- **Shareable view links are self-contained.** `snapshotOfView`/`snapshotOfSavedView` clone filters
  and the five reading choices; `encodeViewSnapshot` writes URL-safe base64 JSON into the
  `viewState` URL intention, and `decodeViewSnapshot` refuses malformed or unknown tokens as a
  whole. `shareViewUrl` writes the canonical board/Search place plus the token; **Copy link to
  saved view** on each row and **Copy link to this view** in `SavedFiltersSection` copy it to the
  clipboard and say **Link copied**. `useUrl` applies it through `applyViewSnapshot` before
  normalising the URL away; on Search its snapshot text becomes the Search query. Links carry no
  identity, saved entry or role check; role-scoped shared views stored on an instance are out of
  scope. Saved views and view maps stay this browser's own.
- **Card filter choices stay selectable before matching work exists.** They remain enabled even when
  no current card matches them — types, initiatives, priorities, tags, statuses, Date created and
  Time in lane buckets, and a searchable assignee picker with removable chips and capped results
  plus Unassigned — so a saved view can be made for future work. The board Search view's person field is the same searchable
  picker with removable chips, capped results and Unassigned, not a native list of every person.
  The Search filter card puts the query field, its result summary and the keyboard hint inside the
  same labelled block as the Quick filters and search properties: on a wide window the header with
  **No filters** / **Filters active** and **Clear filters** sits at the top, then the **Saved
  views** row, the query field, **Quick** filters, the eight fields, and **Stage** and **Signals**.
  The query counts as an active filter; **Clear filters** clears the query, property filters and
  stage while leaving saved views stored. On a phone the saved views row and query stay visible
  while the filter controls and quick chips fold behind the **Filters** toggle. The Search scroller
  reserves a stable vertical scrollbar gutter so the filter card, query field and results table do
  not shift when the list starts or stops scrolling. Results are always ordered by relevance, with
  the board order breaking ties, and there is no sort preference. The compact **Saved views** menu
  sits in its own row above the query, containing the same board and shared saved views through
  the shared `SavedFiltersSection` with the same active marker, update, share, save and delete
  confirmation as the drawer; the saved list is not a full-width block above the fields. Each
  saved-view row also shows how many live items its own stored text and filters match under Search
  rules, independent of the current query, filters, reading choices and stage, reading 0 when
  nothing matches. **No filters** or **Filters active** sits beside **Clear filters** at the right
  of the header unless a saved view matches filters and live layout; then the Saved views control
  itself shows that view's name (truncated with full title) with no separate status label, and the
  phone Filters toggle names it too. Neither ever counts categories, so the active saved view is
  visible without opening its menu. Deleting the active saved view clears the active filters,
  Search query and stage; deleting an inactive one leaves them unchanged. **Save current view**
  reveals the view-name field, with Save and Cancel, in both surfaces. Saved views store the
  current text filter too — the drawer's Text field or Search's query — and applying one in Search
  restores that query (or clears it when the set has none); a text-only set is savable. Each saved
  row's Update control replaces its stored filters, text and reading choices with the active ones
  (Search passes its query), preserving the name/id/board scope and marking it active; it is
  disabled when no filter is active.
  Search's Type, Priority, Tag and Initiative fields use styled listbox menus for card-type marks,
  priority chevrons/tones, tag colour/icon marks and initiative category marks (falling back to the
  Initiative type mark). Every Search filter dropdown shows how many matching items each choice
  holds under the current query, stage and other filters, ignoring that field's own filter; its
  **Any**/**All** choice counts every item matching the other filters, and counts are announced
  as item counts in one right-aligned column with a reserved check slot so selecting an option
  never moves its count. Sub-task items are omitted from Search results and counts, and Sub-task is not
  offered in the Type choices. The wide-window results table splits **Type** and **Name** into
  separate columns so every title starts at the same left edge, with the match excerpt under its
  title; **Blocked** sits in the **Status** column ahead of the status pill, not beside the title.
  The **Due** column shows only a due date (or **—**), never days-in-lane text, and due chips stay
  on one line. The phone row list keeps its title and metadata layout without lane-age text.
  With no query, the Search view lists the board's live items in board
  order without a summary line or match excerpts; typed queries narrow that list. Switching a
  board's top-nav view clears every active card filter and the Search query, so filters never
  follow between Board and Search or another section; switching boards clears them too. The
  global finder's **Search this board** bridge still opens Search with its explicit words and no
  active card filters. **Date created**
  filters by whole days since `Item.createdAt` (`minCreatedDays`, `createdAgeDays`, link token
  `created:<days>`) and Search exposes the same Created choice. **A portfolio board's Search reads
  the entities that board manages instead of cards**: `PortfolioSearchView` searches one row per
  objective across every period (`searchPortfolio`/`portfolioSearchFacets` in
  `src/domain/portfolioSearch.ts`, pure) — matching objective title, key result statements,
  description, period name and mapped initiative titles — with columns Objective, Key results,
  Period, Progress, Health and Initiatives (a row list on a phone). Its filters are Period and
  Health (`No coverage`/`At risk`/`Watch`/`On track`) with counts; card filters, quick filters,
  saved views and the card table are absent. Choosing a row sets `objectiveFocusId` and returns to
  the board view, where `StrategyMap` switches to that objective's period, selects its rail item,
  renders its detail and scrolls it into view; the query still lives in `boardSearch`/`?q=`.
- **Placement is explicit**: a card's board + cell is a `Placement` record (one per board).
- **Boards show initiatives**: a board's flow renders items of the **Initiative** issue type,
  placed by rollup (card children are drill-in). **Only a board that renders cards flows makes
  cards** — a coordination board (program or portfolio) shows bands or objective-grouped flows
  and has no cards flow, so neither the toolbar's *Card* nor the palette's *New card* is offered
  there. *Initiative* is, because an initiative is what such a board is read for. A board has a
  **type** (`band: 'team' | 'program' | 'portfolio'`) that picks its lens: a
  **team** board renders work, while a **program** board aggregates other boards — its own
  initiatives plus a band per linked workflow. On a program board the board's own **Initiatives
  workflow** is the primary band: a sky-tinted shell and larger sticky heading. Its linked
  workflows — linked initiatives and cards alike — sit beneath a quiet **Linked workflows**
  heading in an inset slate group with compact, non-sticky shelves and the lighter cards-flow
  stage columns; only a board's own initiatives flow keeps the deeper initiative stage tint. Bands
  are lenses, not depths: the aggregation graph may be any depth and mix teams with other
  program boards, so long as it stays **acyclic** (`canLinkBoard`). A **portfolio** board links no
  workflows and stores no `linkedWorkflows`: `canLinkWorkflow`, `linkableWorkflows` and the store
  refuse them, a portfolio source offers no workflow to link, and local/service reads drop stale
  links. Its **Board settings** offer **General** only. A **portfolio** board leads with a
  **strategy map** (`StrategyMap`) and nothing else: each **objective** heads the board's own
  **initiatives flow** (`BoardSummary` narrowed with `onlyIds`) holding the initiatives attributed
  to it — from any board, not only this one — with an objective nothing serves named in words.
  `portfolioInitiatives` reads only the root initiatives mapped to an objective, never unmapped
  roots or work reached through a board link. With `objective.write`, each focused objective maps
  eligible root initiatives directly in read mode only — **Edit objectives** does not offer **Map an
  initiative**; only root active initiatives are selectable, a searched nested match is disabled
  saying **Nested under <root> — map <root> instead**, and the picker states the inheritance rule.
  The mapped initiatives are read only in the focused objective's mapped-initiative rows below —
  one row per initiative with its own stage badge and expandable rollup, never status-grouped
  sections and never a second pill list beside **Map an initiative**. **Edit objectives** stays in the main
  board UI as a non-persisted draft (`objectiveDraft` in the store, like the board `draft`): the
  period summary, its period picker, the **Objectives** rail and the focused panel all remain on
  screen, `ObjectiveEditActions` swaps **Edit objectives** for `SaveCancelActions` in the secondary
  bar (Save disabled until changed; Cancel or Escape drops the draft and returns to reading), and
  `PeriodToolbar` (New objective field for the period selected in the summary picker, no duplicate
  picker) appears above the inspector. The rail lists the selected period's objectives and chooses
  which one is open; the focused panel turns into plain field chrome showing objective name,
  description and key results as editable fields (compact `max-w-*`), a prominent top-right
  control group (`data-objective-edit-controls`) with bordered **Move up** / **Move down** buttons
  and a rose **Delete** button (red-tinted, icon-only labels hidden below `sm`), and a per-card
  `details[data-objective-period-options]` disclosure for moving or copying to another period. Moving an objective selects its id before reordering, so the active rail item
  and focused editor follow the moved objective instead of snapping to the new top fallback. It
  does not render warning/progress reading tiles, mapping controls, mapped initiative details or
  initiative flows; editing cards carry no Soft Tint + Cap header. Objectives carry no lifecycle
  status field (`Objective` is id, title, description?, periodId, order?); timing comes from their
  period, and persisted status values are stripped by the v48 migration. There is no separate editor dialog or full-screen surface. Save commits
  periods/objectives/keyResults plus removed attribution edges, the Periods action is hidden while
  drafting, and switching boards while drafting is refused. Periods are managed in their own
  `PeriodsDialog`, opened from the secondary-bar **Periods** action beside **Edit objectives**
  while reading: it lists every period with name, dates, phase and committed objective count,
  offers **New period**, inline `PeriodEditor` edit and **Delete period** always visible — disabled
  with a reason while objectives are committed — and is not shown on the board as inline
  management controls. `PeriodPicker` is a wide dropdown whose trigger and options draw the period
  name on one line above its date range so neither is clipped; the read summary's picker switches
  the displayed period and is also the selected period while editing. Each objective has exactly
  one period (`Objective.periodId`); the selected period drives the visible rail/objective
  readings and editing set, and `PeriodToolbar` is controlled by the same selected period. In Edit
  objectives each card's period-options disclosure exposes `PeriodPicker` to move the objective to
  another period (`moveObjectiveToPeriod`, appending to target order and keeping id/key
  results/attribution) and **Copy to next period** (`copyObjectiveToPeriod`) copies title,
  description and key results into the next chronological period without attribution; both stay in
  the objective draft. `PeriodToolbar` keeps only the New objective field and vocabulary save
  error, and the map draws no period headings. There is no objective commitment limit or
  over-limit warning, and the focused read objective detail shows one **Mapped initiatives (N)**
  heading with its rows within it, with no hint line. Read-mode portfolio objective cards and the
  period summary carry no top accent cap (`data-objective-cap` and `data-period-summary-cap` are
  absent); the objective detail keeps its tinted header row and the period summary its tinted body
  inside a uniform 1px border, never the older 4px left-edge accent border. Editing objective
  fields use plain form chrome without a card header. Portfolio objective cards offer no unmap buttons: an initiative's objective is changed
  or cleared from the side drawer's Parent selector. The read-mode `StrategyMap` is a master–detail
  inspector under the period summary, with no separate **Portfolio at a glance** table:
  `data-objective-rail` lists every selected-period objective in uniform `h-24` buttons
  (`data-objective-rail-item`, `aria-pressed`, with `data-objective-rail-health` and
  `data-objective-rail-progress` readings): each card has title + health pill on top, a full-width
  segmented `StageProgressBar` (`stageCountsOf(roll)`, done/in-progress/committed) in the
  middle, and `percent% · done/total done` opposite a bordered **N Initiative(s)** count pill at the
  bottom (`No mapped work` when unserved) — there is no **Mapped initiatives** line in the rail;
  selecting a rail item sets `selectedObjectiveId` and renders the single focused detail
  (`data-objective-id`, `data-objective-detail`) on the right
  (`lg:flex-row`, stacked below on narrow windows). The rail carries the objective's health and
  progress reading; the focused detail does not repeat them as Health or Progress tiles and draws
  no separate warning callout or detailed Progress card. Static objective information leads the
  focused detail in `data-objective-static` as two cards: **Description** (`data-objective-description-card`,
  clamped to three lines with a **Show more**/**Show less** toggle when long) and **Key results**
  (`data-objective-key-results`, header **Key results**, statements as `data-key-result` tiles
  with a violet target icon and a trailing
  percentage/pp split into a `data-key-result-target` badge by `keyResultDisplay.ts`, display
  only). Both present sit side by side (`lg:grid-cols-[1.25fr_1fr]`, equal row height); either
  one alone spans the full width, with key results tiled by `auto-fit`; neither draws the static
  section. This is followed directly by the
  mapped initiatives section **Mapped
  initiatives (N)** (no hint line), the `Map an initiative` picker and `data-objective-initiatives` /
  `data-objective-initiative-list`: one row per mapped initiative in stage reading order
  (`inProgress`, `committed`, `done`, preserving mapped order within a stage) from
  `objectiveInitiativeRows`/`objectiveInitiativeStatus` in `src/domain/portfolio.ts` (pure,
  unit-tested). Each row (`data-inspector-initiative` with `data-inspector-initiative-stage`/
  `-state`) shows its non-wrapping stage badge (`whitespace-nowrap`), static title text carrying `data-card-id`, a board-origin button (`data-inspector-origin` + `data-open-in-board`) with icon, name and external-link mark, bounded progress bar + percent, derived state (`N warnings` in rose/amber for risk/watch,
  counting the own warnings plus specific issues and subtree findings the page shows when
  expanded, `On
  schedule`, `Scheduled`, `In backlog` (legacy), `Unassigned`, or `Completed <day>` for done)
  and assignee faces or an unassigned dash. At `lg`+ widths the row is a CSS grid whose fixed
  columns align across rows — chevron, stage badge, flexible title, board origin, progress bar,
  percentage, status and avatar — with the origin, progress, percent, status and avatar marked
  `data-inspector-origin`/`-progress`/`-percent`/`-status`/`-avatar`; narrow widths keep the
  wrapping flex row. **A portfolio board opens no card side drawer:** `App` renders no `ItemPanel`
  while the current board is a portfolio, mapped initiative titles stay static text and clicking
  them keeps the portfolio board, while a warning issue title is itself a link
  (`data-card-id` + `data-open-in-board`, indigo with an external-link mark) and both it and the
  mapped initiative's board-origin button leave to the origin board with that item opened there
  (`selectBoard` then `openItem`). Right-click still opens the card menu. Only rows with warnings draw the expand chevron
  (`Expand/Collapse warnings for <title>`) and open a `data-inspector-rollup`; a quiet initiative
  has an empty 24px first-column spacer, no clickable expansion, no rollup and no filler message,
  and keeps its derived status (On schedule, Scheduled, In backlog for legacy/compatibility, Unassigned or Completed).
  `initiativeWarningReading` (pure, unit-tested) splits `health.flags` into `own` (flags starting
  `own*`), `issues` (named connected cards) and `general` (subtree findings with no named issue);
  the row's `warningCount` is `own.length + issues.length + general.length`. The rollup's
  `data-inspector-risks` draws each non-empty section in order: **Initiative warnings**
  (`data-inspector-own-warnings`, `data-inspector-own-risks`, each own flag a `TriangleAlert` row
  with bold label and `why`), **Work below with warnings** (`data-inspector-issue-section`: specific
  issues named by health flags in `data-inspector-issue` rows with warning chips, rule labels and
  `title` from `why`, an issue title link carrying `data-card-id` and `data-open-in-board` that
  calls `selectBoard`/`openItem` for the issue's origin board, and board name on
  `data-inspector-issue-origin` only when issues span several boards). When every issue shares one
  origin board it is named once in the section heading (`data-inspector-issue-section-origin`)
  only if it differs from the mapped initiative's origin; the shared board matching the mapped
  initiative is omitted and rows never repeat it. No done-of-total count or repeated band/board
  origin appears, and no separate Open in board action sits beside the issue title. The rollup is
  an `@container`: from `@[44rem]` each issue row is a compact CSS grid (`16rem` warning column,
  flexible title link and optional origin) so titles and origins align down the panel; from
  `@[56rem]` the warning column widens to `24rem` so up to three warning chips stay on one compact
  line whatever the platform's font metrics. Below `@[44rem]` the row falls back to wrapping flex and the issue title wraps whole
  instead of clipping in a fixed column. On the grid the title truncates with its full text
  in `title`; `min-h-5` controls (and `min-h-6` on coarse pointers for issue links) and `space-y-0.5` lists keep the rows tight. The expanded card's own type is a step larger than the surrounding micro meta: the
  section headings and warning prose are body size (the **General warnings** heading is normal-case
  body size like the others), warning chips and board origins are meta size and issue titles are
  body size. Right-click opens the card menu, and no status-group headings are
  drawn. Key results are statements and never create work or coverage; a trailing target badge
  is a presentational split of the title, never a second stored value or a derived score.
  At the top of `StrategyMap`, `PortfolioPeriodSummary` reads `focusPeriod` (running period, else
  nearest upcoming, most recent past, or undated) through `periodProgress` and
  `periodPortfolioSummary`: period name, `Past`/`Active`/`Upcoming` chip, time left/starts/ended and
  short `w-24` elapsed bar. It carries no health dashboard. `PortfolioObjectiveHealth`
  (`data-period-dashboard`: four separate tiles `data-period-health` with
  `data-period-health-count` — On track, Watch, At risk, No coverage, each a count and status tone
  rather than grouped tags) sits at the top of the left `data-objective-rail` column, directly
  above the Objectives heading and list, in a two-column tile grid. That placement keeps objective
  health reading as a summary of every objective on the left rather than of the selected detail
  card on the right. The period card does not repeat objective/key-result/mapped-initiative
  counts or a `[data-period-count]` tile; those statistics live in the rail and focused detail
  below. `periodTimeReading` is the one wording for the clock. The period summary defaults to `focusPeriod` until its picker selects another period,
  and that selection drives the visible objective set and `PeriodToolbar`. The focus label
  (`Current period` / `Next period` / `Most recent period` / `Period`, `data-period-focus-label`)
  sits directly above the period picker at the same left edge, so there is no reserved horizontal
  gap before the dropdown and the picker still cannot shift when the label changes. Portfolio
  board typography is heavier and uses size for hierarchy: the focused objective title is 18px
  bold, rail titles 15px bold, mapped-initiative titles 13px bold, prose 13px medium, and meta
  labels/chips 11–12px bold; the period summary's time reading and health counts are bold, and
  the period picker name is body-size semibold. Workspace Home is a dense, coloured board library:
  a left rail with All boards, Today, Files, Templates when permitted, **Categories** (org
  structure, built-in General first and always present, one per board, no move up/down) and
  **Labels** (context, many per board) selections whose category or single label restores from the
  URL (`band`, `category`, `label`).
  A category or label is a selection bigger than a filter: choosing one replaces the Workspace
  Home title with its name, choosing another replaces it, and counts sit in one aligned rail
  column (categories and labels both). Labels select one at a time; they never accumulate.
  Every workspace page title carries a hidden-from-AT mark tile: LayoutGrid for Workspace Home,
  LayoutTemplate for Templates, CalendarCheck for Today, Paperclip for Files, Settings for
  Workspace settings, Archive for a category's archived-board view, Building2 for a category and
  Tag plus the label's colour dot for a label. The title text uses `text-display`, the largest
  type step on the page (24px), above every heading, card and control.
  Cards are a 2-column Favorites grid and 3-column All boards grid — no List view, no layout
  toggle — and the whole card opens its board on click/tap while the favourite star, kebab menu
  and archived Unarchive keep their own clicks, and an outside press closes the kebab menu; with
  a clear kind badge (Team emerald Users, Program sky Network, Portfolio violet
  Layers) separate from the board title, a fixed reserved description area, a factual reading
  strip — work: Open, Blocked, Waiting, Discovery; portfolio: Objectives, On track, Watch, At
  risk, including zeroes and never a judgement like **All healthy** — labels wrap
  instead of clipping, a category/label footer, and only favourite + kebab actions. No page stats
  bar, local Filter boards field, Sort or Organize control; Templates is a rail destination of
  compact blueprint drafting cards (blue graph-paper surface with inset plate line, a
  **Template** mark, kind badge, flow/lane counts, quiet Open design and a kebab menu carrying Use
  template / Open design / Rename / Duplicate / Delete; no repeated heavy Use template button, no
  template count) and the existing template editor. The Today rail entry carries the current person's all-issues count and a red
  overdue-or-blocked count. Categories and labels are workspace vocabulary (`boardCategories`,
  `boardLabels`), board assignments ride on the Board design, unknown references read as General or
  are ignored, and PERSIST_VERSION 53 / schema 75 own the migration. General is built in, cannot be
  renamed or deleted, and holds any board without a live category; deleting another category moves
  its boards there. Category and label rows in the rail stay plain — create controls only, no
  edit/delete icons or inline forms — and the selected category/label view hides its **Rename**/
  **Edit** and **Delete** controls behind one quiet vertical-ellipsis options menu beside the title
  (General has none), with the inline form in the main view. The **Archived** button sits at the
  right of the All / Team / Program /
  Portfolio filter row (body-size buttons with 14px marks) only while a category is selected,
  showing that category's archived count; it opens those archived boards read-only until
  unarchived and becomes **Back to <category>** while they are shown. All boards and labels show no
  Archived button. Category rows carry no archived icons, the wider rail keeps ordinary category
  and label names readable, and archived boards are fully read-only — properties, settings,
  flows, lanes, placements, cards,
  comments, attachments and relationships refuse writes in UI, store and server (`409
  board_archived`), and unarchiving is the only write (and cannot bundle other changes). The same workspace shell
  and rail stay on Today, Files and Workspace settings (view=admin), with the current place lit and
  Workspace settings pinned as the rail's sticky footer while navigation, Categories and Labels
  scroll above it;
  Today and Files warm their chunks after the shell settles and on rail hover/focus/press, and a cold
  workspace screen shows a shell-shaped placeholder (rail plus page shape) rather than a blank main region;
  the command palette reaches Workspace Home, Today, Files and every category and label from
  anywhere, and while a board is the surface it also lists that board's views from `boardViews`
  (Discovery and Delivery flows included), omitting them on workspace views;
  Today and Files wear the same tinted canvas, kind badges and reading cells; Today's High
  Priority pulse tile wears a soft warm accent, never the red Overdue/Blocked warning surface.
  The workspace name is public to the signed-in shell and sign-in gate: it replaces the top-bar brand
  label, the phone workspace label, the instance gate name and the browser title suffix, falling back
  to Kanban Toolkit on the browser-only demo. Saving a new name updates both `workspace` and
  `workspaces`, the shell and title immediately, and must not re-trigger the account workspace load
  (the store subscribes only when the auth user object changes). Backups in Workspace settings show
  the server backup directory, let an instance admin choose another path persisted in
  `instance_settings.backup_dir`, and apply it to future copies without moving existing files.
  Workspace settings opens with the Workspace tab's two-column overview (This workspace and Workspace data;
  At a glance counts and Recent snapshots) while keeping its permitted tabs. Attribution rides
  `POST`/`DELETE /api/workspace/objectives/:objectiveId/initiatives/:itemId` (`item.attribute`)
  so an instance keeps it across reloads; a refusal or unreachable server puts the local edge back
  and says why. The portfolio never sets or clears parent decomposition edges. The map is the portfolio's flow and OKR-coverage section, grouped by what the
  work is for, and it carries **no bands**: a portfolio is read for what the work is *for*.
  `linkTeamInitiative` creates a team initiative as a decomposition child of a management
  initiative so it rolls up.
- Dependency state is derived from the two endpoints' cells; never store a dependency
  status field. A dependency runs **across** the decomposition, never along it: `canDepend` refuses
  a self-link, a link to a parent or descendant (the rollup already orders those), any link touching
  a discovery option (discovery stays organized by type and tags until commitment), and any link
  that would close a loop through the links and children already there. The picker and the store
  read the same rule, so a target that is offered is a target the write accepts. Attribution never
  counts as WIP. **An objective is served by a root initiative** —
  one with no decomposition parent, wherever the board that carries it sits (`canServeObjective`).
  A nested initiative inherits its parent's objective through the decomposition, and a card is
  never mapped; `setParent` refuses to give a mapped initiative a parent, so a mapped outcome stays
  a root. That is what keeps progress a partition: the decomposition is a single-parent forest, so
  two mapped roots never share a leaf, each leaf counts toward one objective, and a mapped
  initiative's percentage is its own rollup. In the drawer's **Relationships** tab a connected
  objective leads as one rounded **Rolls up to** table: an indigo target row labelled **Objective**
  with title, period and board, the **Rolls up to** chain rows directly beneath it in the same
  table (each naming its issue type and category); with no objective the chain alone stands under the
  same **Rolls up to** heading, and with neither an objective nor a parent chain no section is
  drawn. A parented item shows its parent
  once, as the last ancestor row of that chain, and every board link in the table — the objective
  row's and each ancestor row's — aligns at the same right edge; Relationships has no separate **Parent** section and no parent or objective
  controls, since the **Parent** selector in Overview is where either is chosen, and its
  **No parent** clears either. A card's selector omits objectives because a card cannot serve
  one; a mapped root lists initiatives disabled with the reason to choose **No parent** before
  picking one. **Progress below** is only the detailed view of the progress bar — percentage,
  done-of-total and the three delivery stage counts — with no separate item-count line, grouped
  waiting/working/finished text, risk chips or child-list filter; risks stay in the warning
  summary and on the cards. **Planned dates** follows **Progress below** before **Breaks down
  into** and carries no dated-count summary beside its heading. **Breaks down into** lists every
  direct child whole as a link to that child: the whole row opens it, navigating to the child's
  own board with its drawer open when it lives elsewhere and showing that board as an away chip
  with an arrow. Relationships uses no leading decorative dots: **Breaks down into** is one flat
  list in stage order whose rows put the title above its issue type and category, matching the
  chain, and carry a current-status badge; dependency rows keep their status badge. Relationships does not list an item's board
  placements (no **On these boards** section).
  **An initiative serves one objective**, so attribution
  is a choice and not a set: mapping one that already serves another *moves* it, the same shape as
  `setParent` and a board's kind, and `setAttribution` is the one door that keeps it.
  `okrCoverage` surfaces an objective with no mapped initiative; the portfolio reads only mapped
  root initiatives. In a card's **Relationships → Objective**, the objective
  card links to the portfolio board that reads objectives — the current portfolio, else the first
  active one (`portfolioBoardFor`) — and scrolls to that objective; with no portfolio it stays
  disabled. An initiative card's hierarchy/connections badge scopes the Connections lens without
  opening the drawer; a card's dependency badge still opens Relationships. At **Summary**, an
  initiative's discrete progress dashes and percentage show without an item-count line; the title
  shares its row with the top-right marks and the percentage sits beside the bar, keeping the face
  compact. The card faces at Full and Summary draw one separated dash per delivery item, grouped
  Done → In Progress → Committed (and legacy Backlog) in the unified stage palette; the drawer's
  **Progress below** keeps the continuous stage-share bar over the same counts and accessible text.
- **A key result is a statement, not a measurement.** It is an id, an objective and a line of
  text — what the objective means, in the words of the people who set it — and nothing else. The
  focused objective fields in Edit objectives edit the list, and the focused read detail lists the
  statements on the objective. A
  number entered by hand cannot be connected to the work, so it can disagree with the work and no
  test can find the disagreement. **An objective's completeness comes from the work that serves
  it**: `objectiveRollup` returns the same `Rollup` an item gets, over the union of the leaves
  below the initiatives attributed to the objective — each leaf once, however many attributed
  initiatives sit above it. An objective nothing serves has **no** rollup (`undefined`), not 0%:
  the coverage gap says that in words. An objective has **no score and no target date of its own**:
  a **period** is the record that says when it is due, carrying a name and a window
  (`start`/`end`), and an objective names one (`periodId`). An objective's completeness is the only
  measure a person reads; a number typed at the end of a period would be a second answer to the
  same question.
- Limits are per-lane `wipLimit`s, and a board's `wipEnforcement` says what they do: **visualize**
  (the default) tints a lane at or over its limit and lets moves through, **justify** holds a move
  that would breach until a reason is given — recorded on the card — and **block** refuses it. The
  rule lives in `moveCard` alone, the one seam every path into a lane goes through, and it
  **answers** whether the card is now in the lane, because a drop is a move *and* a position: the
  caller writes the position only when the answer is yes, or it lands the card the policy just
  stopped. A held move carries the place the gesture offered, so answering lands the card where it
  was dropped rather than at the end. WIP is the cards flows' own: their limits can hold or refuse a
  move. An initiatives **section** may also carry a WIP limit, but it is a **warning only** — the
  count is the initiatives whose rollup put them in that section, and a card move is never held or
  refused by it. Counts read the **column**, not the view: narrowing what you *see* (search,
  filters) never changes the load a column carries.
- **Exit criteria gate moving forward out of a cell.** A cell may list **exit criteria**
  (`Lane.exitCriteria`, at most 50, each an id and at most 2,000 characters) — the steps a card must
  complete before it moves forward. Lane settings offer them; the card drawer shows the current
  cell's criteria with ticks per card (`Item.criteriaChecks`, at most 500, one per criterion, time,
  optional person and note). `criteriaOf(lanes, laneId)` reads a lane's own criteria plus every
  ancestor's, root first, so a child cell inherits the parent's list without a copy; settings edit
  only the lane's own list. The move gate reads `criteriaOnLeaving`: an inherited criterion applies
  only when the destination leaves the lane that owns it, so moving between sibling subcolumns of
  Dev stays inside Dev and asks neither Dev's nor In Progress's criteria, while Column 1's own
  criteria still apply leaving Column 1. A card cannot move forward out of a cell (to a later or
  same stage other than backwards) while any criterion whose lane it leaves is unticked:
  `movesBackward` exempts only a move to an earlier stage, and the domain rule in `moveCard` refuses the rest with `exit_criteria_open`
  before the WIP policy, names the cell and the remaining count, and the store announces it as it
  does a blocked WIP move; a WIP reason does not waive it. `CriterionState` carries the owning
  lane (`laneId`, `laneName`): when any criterion is inherited, the Full card checklist and the
  drawer's Exit criteria rows show `via <column>` (`data-criterion-source`, title `Applied by
  <column>`), while a single cell's own list repeats no column name. Moving backwards to an earlier stage,
  repositioning within the cell (position only), entering a cell, and a fully ticked card all pass;
  a tick stays on the card after it leaves. While a card or group with open criteria is dragged over
  a forward destination outside the source cell, `exitCriteriaMoveBlock` previews the same refusal:
  the gap turns rose and a hint on `DragLayer`, in front of the dragged card, reads **Exit criteria
  open** with the cell and remaining count; the target lane carries `data-drop-refusal` and a
  no-drop cursor, and a backward or same-cell destination keeps the ordinary gap. A cell's
  `LaneInfo` tooltip asks for the control only for the lane's own policy, own exit criteria or
  both, showing that policy then an **Exit criteria** section below it — inherited criteria add
  neither the control nor a tooltip section; its glyph is 15px (full white on an over-limit
  header) so it stays easy to spot. The card face shows the gate at every
  detail level: at Full the checklist sits in its own section below the card footer, each row
  ticking (or unticking) the criterion without opening or dragging the card and disabling when the
  card is locked or read-only; shift-clicking a row is the card's multi-select gesture and leaves
  the criterion unchanged; Summary shows an amber-to-emerald chip with ticked/total
  counts; Compact and Mini carry no marker but keep the counts in their accessible name and hover
  reading; a cell with no criteria shows nothing.
  A refused forward move raises a visible
  `MoveBlocked` notice (`MoveBlockedNotice`, view-only in the store) above the board's foot — above
  the bulk bar while selecting — naming the card or count, the cell and the unticked criteria and
  dismissing itself after a short timer; Dismiss or the X ends it sooner, as do ticking a criterion,
  opening the card, a successful move or a board/view change. Ticking or unticking a criterion
  appends an `edited` history entry (`Ticked exit criterion “<text>”` / `Unticked exit criterion
  “<text>”`, or without the text when no lane lists it any more) with the actor and time; no-op
  refusals write none. Copied flows, duplicated lanes and duplicated boards give their criteria
  fresh ids; templates carry none, and neither status, rollup, WIP nor warnings read them.
- **Flow groups its readings into three URL-addressable sections and reports stage time.** A team
  Flow has **Cycle time**, **Work in progress** and **Delivery & forecast** sections
  (`metricsSection` in the store, `section=cycle|wip|delivery` in the URL with `cycle` the silent
  default); the header readings, filters, Definitions and Export CSV stay above them. Each section
  uses a responsive two-column grid on wide screens and one column on a phone. `stageTimeSummaries`
  reads delivered cards' `flowStats` segments into Committed and In Progress (median, p85, p95, n;
  legacy Not Started folds into Committed, a card that never entered a stage is not in that stage's
  sample, discovery and pre-commit time are excluded, and time across cells of one stage stays in
  it). `stageAging` ages open delivery cards from entering their current stage — same-stage moves
  do not reset the clock — and flags a card with an open block; **Aging WIP by stage** draws those
  cards against the same summaries' p50/p85 zones, opening a card drawer on click, and the
  cycle-time scatter tooltip carries the card's stage split. **Cards in flight** is the compact
  oldest-in-stage list using the same p85 values; all cards render in a measured five-row area with
  its scrollbar shown by default, so the paired chart never resizes. **WIP and age** is always
  weekly (never daily), with a summary (in flight, average age, 8d+), an
  average-WIP line, four age bands and a folded weekly table. Program Flow stays the high-level
  comparison and uses none of the detailed charts.
- **Program Flow compares linked workflows at high level; a portfolio has none.** Flow is offered
  on team and program boards only (`boardViews`, the store's `setMetrics` and the palette all read
  the same rule; a portfolio link lands on its strategy map). A program's Flow is `ProgramFlowView`
  over `src/domain/programFlow.ts`: each active linked cards workflow shows In flight, Delivered in
  the window, Lead time, Cycle time and Flow efficiency from its own owner board's moves; each
  linked initiatives workflow shows Open, Delivered, Delivery time and Oldest open from the
  Planning clocks (`planningInitiatives`/`planningRecords`), archived completed roots included
  and cancelled or discarded branches excluded; discovery flows are never compared. The shared `flowWindow` is in the URL (`range`), each workflow
  is read separately from workspace movements merged with local logs, nothing is summed across
  workflows, and the overview carries no detailed charts, forecast or CSV export.
- **Initiative planning is a lighter reading, separate from Flow.** `PlanningView` is lazy and
  served on team and program boards only; a portfolio stays on its strategy map. It reads the
  board's top-level initiatives in its own initiatives flow — archived completed ones included,
  roots within the board's population only, leaves across boards, cancelled or discarded branches excluded.
  Commitment is the first delivery leaf entering Committed (creation if created committed) and
  discovery options or discovery moves never enter the sample; delivery is the last leaf reaching
  Done; delivery time is the difference; none of it is stored, and archiving is not the delivery
  timestamp. Its history window is calendar months (`planningWindow.ts`, 6/12/24 or all, URL
  `months=…`) and charts bucket by calendar month; the initiative-category filter and the three
  sections **Plan**, **Open initiatives** and **History** (`planningSection.ts`,
  `section=plan|open|history` with `plan` silent) live in the URL. Forecasts are seeded lead-time
  Monte Carlo (`initiativePlanning.ts`): each open initiative samples a remaining delivery time
  from the window's delivered-initiative duration sample, conditioned on elapsed time since
  commitment; independent trials take the latest finish for "when these are done" and count
  finishes by a date; three delivered initiatives are the minimum sample and a card older than
  every sample duration uses one p85 of extra tail. The Plan tab's inline **Forecast scope**
  chooses a view-only subset of committed open initiatives and shows historical average open WIP
  as capacity context. **Target timeline** groups committed open initiatives by target-end/else
  due calendar month against forecast p85 finish months; `initiativeTargetRisk` classifies target
  end vs delivery p50/p85 (On track, Tight, At risk, Past target, No target, Unassessed), and the
  target risk / planning gaps panels sit beside it. Open initiatives is sortable and adds
  **Initiative age by stage**, forecast p50/p85 and chance-by-target; History shows monthly
  throughput (no capacity line), **Delivery time by month** (`planningDeliveryByMonth`), the
  distribution and delivered list. Nothing from the scope or plan is persisted, and no manual
  estimates, split rates or capacity inputs are added. An instance reads workspace-wide moves
  through `GET /api/workspace/movements` without `boardId`; the board-scoped Flow route is
  unchanged.
- **Initiative health is one list for the drawer and the dashboard's Health column.** `initiativeHealth`
  carries both the findings about the work below (`blocked`, `waiting`, `overdue`,
  `dueBeforeTarget`, `cancelled`, `stale`, `unowned`, `lateStart`, `outlasted`, `uncommitted`) and
  the initiative's own warnings (`ownBlocked`, `ownOverdue`, `ownDueSoon`, `ownLateStart`,
  `ownDueBeforeTarget`). The side drawer renders that list and the dashboard Health column renders
  the same list, with the same labels, reasons and tones; the own warnings count toward the level.
  Overdue and due-before-target promises below roll up as `N overdue` (risk) and
  `N due before target` (watch), naming the item and dates when one; a card that carries one of
  those own warnings does not repeat the parent's rollup under From the parent initiative. Items
  that depend on an initiative are not a health warning; their wait is read on the dependent items
  and in Connections.
  An own late start is **Late start** (the initiative's target start passed while its derived
  section is Committed) and is distinct from the below-work **N late start** flag. Cancelled
  delivery work below reads **N cancelled** and is left out of progress. Discovery options are
  excluded from every delivery health input and flag.
  A completed or archived initiative raises no own warnings; card faces filter `own*` flags so the
  compact face keeps its own due/late-start vocabulary. On initiative cards the people sit in the
  foot beneath the progress reading at Summary and Full alike — a foot with only people is still
  drawn — so the two densities read the same rows in the same order. Regular cards likewise put
  their people at the right of the footer band beneath the meta row, alongside a saved external
  link; their tags and sub-task progress stay in that meta row. At Full, initiative tags sit at the
  left of the footer band ahead of the other foot facts, and a foot with only tags is still drawn;
  Summary keeps dropping tags.
- **An error report is about the code, never the workspace.** `POST /api/errors` accepts a
  message, a stack, the path, the view, the build and the browser — not a place's query, which is
  where board and item ids live. Reporting is silent in development, capped per page, and the
  endpoint answers `503` rather than failing when its database is not configured.
- **Stage columns use six distinct colour families across both boards; progress shares them.**
  Ideas is plum/violet, Explore amber, Ready to commit warm taupe (stone), Committed slate, In
  Progress indigo and Done green; legacy Backlog aliases Ideas and Not Started aliases Committed.
  `STAGE_COLOR`, `STAGE_ACCENT`, `STAGE_BAR`, `STAGE_COLUMN`, `STAGE_PILL`, `STAGE_DOT`,
  `stageChip`, `STAGE_STACK`, `BUCKET_DOT` and `statusDot` read the one unified palette in light
  and dark. Progress bars, the Cumulative Flow diagram, the drawer Flow split, pips and dashboard
  chart marks use those six families in the lighter Stitch segment tones
  (`--color-chart-{ideas,explore,ready-to-commit,committed,in-progress,done}`), never a separate
  chart palette, and no stage family is reused across Discovery and Delivery; chart furniture keeps
  `--color-chart-{track,grid,axis}`. Delivery progress reads Committed slate, In Progress indigo
  and Done green; Discoveries stay violet, amber and taupe. Status treatments stay distinct from
  stage fills — rose for Blocked / WIP breach (Discovery and Delivery alike), amber warning pills
  and emerald success/health readings — and stage identity never relies on colour alone (names,
  dashed Discovery/solid Delivery frames, queue gate). See
  [docs/stage-colour-style-guide.md](docs/stage-colour-style-guide.md).
- **The dark theme redefines what a colour step means; a class names a role.** Under `.dark`
  every Tailwind step keeps its job and changes its value (`src/dark.css`), so a component is
  written once and there is **no `dark:` variant** anywhere. That holds only while a class says
  what it is for: a card or panel is `bg-surface`, never `bg-white`; a fill that carries white
  words is `bg-solid-<hue>-<step>`, never the bare step, which is ink and gets lighter; a view's
  ground is `bg-ground` and a dialog's veil `bg-scrim/NN`. A colour mixed in script carries both
  answers (`themed`, `tintOn`, `softChipColors` in `src/lib/colors.ts`) — never a hex in a `style`
  that only the light theme was checked against. `legibility.test.ts` enforces the class rules.
  The choice itself (`system | light | dark`) is this browser's, under its own key
  (`kanbantoolkit-theme`), and never part of the persisted workspace.
- **Three conditions decide the layout, and a variant is for a measure.** *Phone* is
  `(max-width: 639.98px)`; *handheld* is `(max-width: 639.98px), (max-height: 479.98px)`, so a phone turned
  sideways keeps the phone's panels; *coarse* is `(pointer: coarse)` and *no hover* `(hover: none)`. They are the
  variants `phone:`, `handheld:`, `no-hover:` and Tailwind's `pointer-coarse:` (`src/index.css`), and the hooks
  `usePhone()`, `useHandheld()` and `useCoarsePointer()` (`src/lib/viewport.ts`) say the same. A size, a gap or a
  hidden control is a variant; a hook is only for a different structure — a sheet instead of a popover, a
  hold instead of a drag. There is no second set of components, and a wide window with a mouse is the
  layout that does not change. Under a coarse pointer a control is at least 44 px (`tap`), 24 px inside a card
  or an element marked `data-dense`, and a field is 16 px, set centrally so a phone's browser does not zoom.
  `e2e/phone/*.spec.ts` run in the `phone` project (390 × 844, touch); `support.ts` holds
  the audit — `smallTargets` and `smallFields` must be empty and `pageOverflow` no more than zero for
  every screen a spec owns. What counts as a page of a flow is one rule in `src/domain/columnStrip.ts`.
- While actively developing, run the targeted tests for the area you touched (`npx vitest run <files>`,
  plus typecheck/lint as you go) rather than the full suite — the full regression takes a minute and
  most iterations don't need it. Before finishing any task (landing it), run the fast checks CI runs
  for code: `npm run typecheck`, `npm run lint`, `npm run spec:validate`, `npm run scan` and
  `npm run portable`, plus the targeted tests for what changed. Changes to the build, the site, the
  docs or the Node entry also need `npm run build`, `npm run size`, `npm run site:check`,
  `npm run docs:check` and `npm run smoke:node`. **Do not run `npm test` or the full Playwright matrix
  locally unless the user explicitly asks for the full suite** — the hard rule above overrides any
  earlier expectation to run them before finishing or pushing.

## Persisted state (localStorage)

The browser cache persists under the key `kanbantoolkit-state-v3` via `zustand/persist`. The key does
not change. The `version` in the persist config (`PERSIST_VERSION` in `src/store.ts`) does. When you add a
**required field** to a persisted entity (Board/Lane/Item/Placement):

1. bump `version` in the persist config, and
2. add a `migrate(persisted)` that backfills the field for old data.

Also make display components defensive for fields that may be missing on rehydrate. `BandBadge` is the
pattern: a board saved before bands existed falls back to `team`. A hard refresh with stale
`localStorage` should never throw.

## Commands

```bash
npm run dev          # Vite dev server for the app
npm run build        # typecheck, the client, the site and the Node server bundle
npm run size         # gated first-download JS size, from the manifest
npm run server       # the self-hosted server, from dist/server.js (run the build first)
npm run typecheck    # tsc, no emit
npm run lint         # oxlint
npm test             # vitest: the full unit and server suite — only when the user asks
npm run scan         # the forbidden-services rule (scripts/scan-deps.sh)
npm run portable     # the portable core imports no Cloudflare binding
npm run test:e2e     # Playwright, against the built app — targeted specs only unless the user asks
CI=1 npm run test:e2e # full fresh-server browser matrix — only when the user asks
npm run ci:local     # the CI checks and browser matrix, with CI=1 — only when the user asks
```
