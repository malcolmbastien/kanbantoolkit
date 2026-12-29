# Timeline / Gantt parity plan

**Status:** research and delivery plan, not an implementation change
**Reviewed:** 27 December 2026
**Scope:** the **Team** and **Program** board Timeline view
([`TimelineView.tsx`](../src/components/TimelineView.tsx)); portfolio boards keep their strategy
map and are out of scope.

**Implementation status:** **Phase 1 read parity and Phase 2's direct-editing core are complete;
Phase 3's scheduling intelligence and Phase 4's sharing/export basics have started landing.** The
timeline offers semantic Day/Week/Month/Quarter/Year scales with Fit and adaptive headers,
dependency lines and notices, search/filters with per-choice counts, grouping and sorting,
configurable label columns, colour lenses with a legend, URL-encoded reading state, local saved
views and milestone vocabulary. With write permission, bars/resize handles/milestones/due markers
and unscheduled work write through one atomic, validated `setSchedule` seam with undo/redo,
keyboard/touch date editing, shift-click bulk move, dependency authoring/removal, an opt-in atomic
dependency cascade with ghost preview and fixed-work conflicts, a derived critical-path/float
lens, and an exclude-weekends scheduling option. **Copy link** and read-only **Export CSV** cover
the reading; manual row order (buttons, keyboard, drag) and explicit group expansion state live
in the URL and saved views. Still open: inline editable label columns, visual weekend hiding/week
start/fiscal labels, the gated baseline decision, plan-scale performance measurement, print/image
export and optional timeline creation.


## Verdict

Our timeline already does the hardest **programme reading** work better than a generic Gantt: it
is derived from one graph, lays out a Program board's top-level initiatives and every dated
descendant across boards, draws child windows, separates due promises from plans, warns when a
promise precedes the plan, centres today, and keeps the zoom in the URL.

Where it is short of the market is the **planning surface**. Jira, monday, Asana, Linear and
ClickUp all treat their timeline/Gantt as something you can work in: bars move and resize,
dependencies are visible and editable on the chart, conflicts turn red, zoom changes the time
granularity (not just the pixel width of a day), and filters, grouping, milestones and
critical-path aids make a large plan readable. Our timeline is still a read-only picture with one
fixed hierarchy mode and three day-width steps.

The data model already carries what most of that needs: target start/end, due date, the
hierarchy forest, wait-for links, permissions, history and offline writes. The main work is a
pure scheduling/geometry layer, direct-manipulation UI, view controls, and a small number of
explicit data decisions (milestones, baselines, working days).

**Recommended order:** read parity first (scales, dependencies read-only, filters/grouping),
then direct editing and dependency creation, then scheduling intelligence (critical path, cascade,
baselines), then reach/hardening (saved views, export, large-plan performance, touch/keyboard).

---

## 1. What the five leaders ship

Sources are listed at the end; features were checked against vendor help and changelogs in
December 2026. Plan gating varies and is deliberately left out of the comparison except where
it explains why a feature exists.

### Jira Cloud — Timeline

- Interactive bars: drag to reschedule a work item, drag bar handles to change duration; moving a
  parent moves its subtasks. Rows can be reordered by dragging names.
- Hierarchy and scope: epics plus work items (newer timeline releases include subtasks and
  standalone items, with toggles for hierarchy depth and standalone work); releases can be shown
  on the timeline.
- Dependencies: “blocks / is blocked by” work-item links drawn as lines; dependency details
  remain visible for collapsed parents; overlapping dates turn the dependency red; dependencies
  can be created by dragging from a bar handle or from the side panel.
- Roll-up: parent dates can roll up from children (earliest start, latest due), progress rolls up
  from child statuses.
- Axis and navigation: **Weeks / Months / Quarters** scale, **Today** marker and button, horizontal
  scroll, optional fields/columns such as assignee and status (inline editable), filters for
  assignee, status, type, label, component, priority, dates and dependency state; search by
  summary/description.
- Views and output: saved/managed timeline views, filter scopes, CSV export, static image and
  embed/screenshot options (Advanced plans add auto-scheduler, scenarios, capacity and a
  dependencies report).

### monday.com — Gantt / Timeline

- Board-backed Gantt: a board's Timeline or Date column becomes horizontal bars on a calendar;
  drag to reschedule, edit item values, open the item popover from a bar.
- Dependencies: dependency column with arrows; dependency types FS/SS/FF/SF, flexible/strict/no
  action modes and lead/lag; dragging a delayed item can shift every dependent item.
- Critical path, milestones and baselines: critical path highlighted in red; milestones as
  diamonds; baseline snapshots drawn as grey bars with green/red drift compared with the current
  plan.
- Presentation: zoom days → years plus auto-fit and `+/-`; group by group/board/column, sort
  groups, colour by status/group, label by item/owner/status, group summaries, colour legend,
  show/hide weekends, choose first day of week and fiscal year, show today indicator, show/hide
  dependencies.
- Reach: filters (temporary or saved), public share links, dashboard widget, PDF/Excel export,
  collapse groups, keyboard collapse shortcut, and per-item updates in a pop-up.

### Asana — Timeline and Gantt

- Timeline: horizontal bars from start/due dates, drag bars and bar ends to move/resize, drag
  unscheduled tasks from the unscheduled section onto the timeline; select and drag several
  tasks together.
- Dependencies and conflicts: dependency connector dot on bar hover, drag to connect; grey lines
  when sequencing is clean and red lines when dates overlap a dependency. Subtasks expand under
  their parent; tasks can be marked as milestones and draw as diamonds.
- Critical path: layout option highlights the chain of dependent tasks that would move the
  finish date; tasks with due dates form the calculation.
- Time scale: zoom from hours/days through weeks, months, quarters, half-years and years.
- Gantt: presentation-ready time-based view with durations and dependencies, dependency settings,
  auto-scheduling and baseline comparisons on higher tiers; filters and custom-field colours
  remain available.

### Linear — Timeline / Roadmaps

- Project-level by design: timeline shows **projects**, not individual issues; each project is one
  bar with start/target date, milestones are diamonds on the bar, and dragging a project moves
  its milestones unless a modifier keeps them.
- Dependencies: project-to-project end→start links with blue (met) and red (violated) lines;
  create by dragging from the bar end; dragging a blocked project pushes downstream backlog/planned
  projects (modifiers let you move one project or the whole chain); started projects stay put.
- Navigation: offscreen project indicators with dates that can be dragged to reorder; chronology
  bar with a cursor date; optional week numbers; shortcuts for Today and Week/Month/Quarter/Year.
- Display: group by initiative or other attributes; show/hide the project list and project
  properties (milestones, dependencies, lead, members, priority, status, health); show team
  cycles as an overlay; hide prediction bars; completed-project range filter; add milestones by
  right-clicking a date on the timeline.

### ClickUp — Gantt

- View at any Space/Folder/List: left task sidebar + right calendar grid; drag to reschedule,
  resize bars, set dates by clicking a day/week for unscheduled work; drag to pan with modifier.
- Dependencies: connector handles on both ends of a bar, drag to create, arrow follows the
  blocker→dependent direction, double-click/line control removes; attachments/relationships can
  also be managed outside Gantt.
- Scheduling intelligence: “Reschedule dependencies” cascades downstream date changes when a bar
  moves; critical path highlights zero-float tasks in red and is group-aware; slack time is shown
  as a dashed bar; milestones are a task type and draw as diamonds.
- Presentation: Day/Week/Month/Quarter/Year scales plus Flexible zoom with Cmd/Ctrl+scroll;
  critical path and slack toggles; colour by status/priority/assignee; group/filter; baseline;
  show personal time off; PDF/PNG export and public view sharing/embedding on higher plans.

### Cross-product pattern

| Capability | Jira | monday | Asana | Linear | ClickUp |
| --- | --- | --- | --- | --- | --- |
| Bars from dates | ✓ | ✓ | ✓ | ✓ (projects) | ✓ |
| Drag/resize dates | ✓ | ✓ | ✓ | ✓ | ✓ |
| Dependencies drawn | ✓ | ✓ | ✓ | ✓ (project E→S) | ✓ |
| Conflict lines (red) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create dependency on chart | ✓ | ✓ (column/visual) | ✓ | ✓ | ✓ |
| Cascade/reschedule dependents | Advanced | ✓ modes | Gantt | ✓ | ✓ |
| Critical path / slack | Advanced | Critical path | ✓ | highlights violations/paths | ✓ / slack |
| Milestones | Releases/dates | ✓ | ✓ | ✓ (project) | ✓ (task type) |
| Semantic zoom / fit | Weeks–Quarters | Days–Years + fit | Hours–Years | Week–Year + keys | Day–Year + flexible |
| Search / filters | ✓ | ✓ | ✓ | ✓ | ✓ |
| Grouping / sorting | ✓ | ✓ | Sections/fields | ✓ | ✓ |
| Configurable columns / inline fields | ✓ | ✓ | ✓ | ✓ display properties | ✓ |
| Baseline comparison | scenarios | ✓ | Gantt (higher tier) | — | ✓ |
| Saved/shared views + export | ✓ / CSV / image | ✓ / PDF / Excel / embed | ✓ | shared links/views | ✓ / PDF / PNG / embed |
| Working-day/weekend/fiscal settings | Working days | Weekends, week start, fiscal | — | Cycles overlay | Time off, zoom |

---

## 2. Where our Timeline stands today

### Strengths to preserve

- **One graph, no second plan.** Initiatives and descendants come from placements,
  decomposition and target windows; archived branches are excluded; rollup and progress are the
  same derived readings used by the board and dashboard.
- **Programme hierarchy.** Program boards get top-level swimlanes, descendant rows across boards,
  guides, child-derived windows, dashed rollup bars when the initiative has no dates of its own,
  and an undated tray counted rather than placed.
- **Promise vs plan.** `targetStartDate`/`targetEndDate` and `dueDate` are distinct; a due date is
  a rose diamond; due-before-target gets a warning treatment in bars, rows and tooltips.
- **Reading aids already built.** Today line and centring, row focus controls for offscreen bars,
  non-overlapping packed rows, stage colours, people stacks, accessible labels, keyboard focus
  on bars, phone layout for reading.
- **Pure layout core.** `timelineLayout.ts`, `timelineWindows.ts`, `programTimeline.ts` and
  `timelineZoom.ts` already separate geometry from React, which is the right base for scales,
  dependencies, tests and non-DOM rendering.

### What is missing for parity

1. **No direct schedule editing.** Bars and milestones are buttons that open the item panel;
   dates can only be changed in the panel. No drag/resize, no drag-from-unscheduled, no
   keyboard schedule editing, no undo / batch scheduling.
2. **No dependency reading on the timeline.** Dependencies exist as wait-for `ItemLink`s and are
   shown in Connections and Relationships, not on the timeline. No arrows, no date-overlap
   conflict colouring, no create/remove on the chart.
3. **No critical path, slack or cascade.** No derived scheduling engine; no way to see which
   chain controls the finish date or to shift dependents when a blocker slips.
4. **Zoom is pixel width only.** Compact/Normal/Wide change day width from 20/28/56px; there is
   no Week/Month/Quarter/Year scale, adaptive header tick density, fit-to-work, pinch/⌘-scroll
   zoom, or continuous anchor preservation beyond the fixed steps. Current `timelineZoom.ts`
   deliberately caps day width for legibility; parity needs semantic scales, not just more
   arbitrary widths.
5. **No filtering or search.** Only initiative/top-level/unscheduled counts, Today and zoom; no
   filter by owner, stage, board, type/category, priority, tag, health/warning, date range or text;
   no saved timeline views.
6. **Grouping and row controls are fixed.** Program swimlanes are fixed; no group-by-owner/board/
   stage/type, no sort within groups, no reorder rows, no configurable frozen columns, no inline
   editing from the label column.
7. **Milestones are implicit.** Equal start/end draws a point and a due-only item draws a due
   milestone, but there is no explicit “Milestone” mode/affordance, no milestone list, and no
   clear distinction between a milestone and a one-day span in the reader's vocabulary.
8. **Working-time controls are thin.** Weekends are always shaded and Monday is always the week
   start; there is no hide-weekends display, working-day duration, first-day setting, fiscal
   year label or holiday/time-off concept.
9. **No baseline comparison.** Nothing compares current target windows with a saved plan; item
   history keeps edits, but not as a structured plan-vs-actual overlay.
10. **No export/share beyond the URL.** The address already carries board, view and zoom; no
    full view-state link, CSV/PNG/print export, or shared saved timeline view. (Public link
    sharing/embedding is a product decision, not automatically required.)
11. **Scale risk is unmeasured.** Every day column, grid line, row and bar is in the DOM. A
    Program timeline with hundreds of descendants and a multi-year axis, or continuous zoom,
    needs a profile and likely viewport windowing — measured first, per the performance rule.
12. **Spec hygiene.** `openspec/specs/timeline/spec.md` still contains legacy Portfolio timeline
    wording even though `boardViews.ts` offers Timeline on Team and Program boards only. Clean
    that up while updating the contract.

---

## 3. Parity target and non-goals

**Parity definition for this product:** a reader can open a Team or Program timeline and
understand the plan without leaving it; a planner with write permission can adjust dates and
dependencies directly, see conflicts and the chain that controls the finish date, filter the
plan down to what matters, change the time scale to fit the plan, and share or export the reading
— while every value remains derived from the existing graph and all writes obey the existing
permission, lease, history, offline and server rules.

### Core parity (P0)

- Direct schedule editing on bars, milestones, due markers and the unscheduled tray.
- Dependency lines drawn on the chart, with conflict state, details and create/remove.
- Semantic scales (Day/Week/Month/Quarter/Year), fit-to-work and pointer/keyboard zoom.
- Search, filters, grouping/sorting, column visibility and legends.
- Explicit milestone mode and clearer key-date vocabulary.
- Saved/local timeline views and a complete shareable URL (not public sharing).

### Strong parity (P1)

- Critical path and slack derived from dated work and wait-for links.
- Opt-in dependency rescheduling/cascade with preview, fixed started/done items and modifiers.
- Baseline snapshot/comparison (one deliberate snapshot per board, or a clearly scoped plan
  store; see decision below).
- Working-day display and duration settings (hide weekends, week start, working-day arithmetic);
  fiscal-year labels only if requested.
- Multi-select/bulk shift and row reorder; keyboard equivalents for all drag actions.

### Later / optional (P2)

- PNG/CSV/print export and printable read-only view; public/embed sharing is not assumed.
- Standalone board-level milestone records (if item milestones are not enough).
- Holiday/time-off calendars and resource/capacity views.
- Inline creation of new cards/initiatives directly on a timeline date.
- Large-plan row/day virtualization and mobile long-press scheduling gestures.

### Explicitly not copied

- **No sprints, story points, velocity, workload capacity or time tracking.** They are separate
  planning models and the product's non-goals already exclude them. Linear cycles/Jira
  releases/Monday capacity are context, not required parity.
- **No four dependency types or lead/lag in the first pass.** Our dependency model is one
  meaning: the dependent waits for the blocker (`ItemLink` from blocker to dependent, enforced
  acyclic by `canDepend`). Start-to-start/finish-to-finish and lags are a new scheduling
  semantics; revisit only after the simple wait-for graph is interactive and useful.
- **No hour-level or timezone scheduling.** Work is planned in local calendar days
  (`YYYY-MM-DD`); hours/timezones add complexity without matching the card/initiative model.
- **No new date copy or stored status.** Drag/resize writes `targetStartDate`,
  `targetEndDate` (and a dragged due marker writes `dueDate`) through existing validators; bar
  colour and progress remain derived from stage/rollup.
- **No external service, font, tracking or AI dependency.** Everything works in the static
  browser build and the self-hosted server alike.

---

## 4. Delivery plan

### Phase 1 — Read parity foundation (P0)

Goal: the timeline reads like a planning surface before we let it write.

1. **Semantic time scales and axis**
   - Replace the three day-width steps with a **Scale** (Day · Week · Month · Quarter · Year) plus
     density/fit controls. Adaptive header bands: day numbers at Day/Week, week numbers at
     Month, month + quarter labels at Quarter/Year; month/period bands always align to the
     visible domain (never blank edges).
   - Fit-to-work (**Fit**), zoom buttons, ⌘/Ctrl-wheel and pinch zoom around the pointer or
     scroll anchor; preserve the anchored day on scale changes.
   - Keyboard shortcuts (`T` Today, `+/-` zoom, optional `1–5` scales) and URL state; keep old
     `zoom=compact|normal|wide` links valid by mapping them to the nearest scale/density.
2. **Dependency overlay (read-only first)**
   - Add pure `timelineDependencies` producing edges between bars visible in the layout (including
     collapsed-parent members represented by a summary/edge indicator). Use the existing
     blocker→dependent `ItemLink` direction and a date-based conflict rule: a dependent whose
     target starts before its blocker's target ends (with the same-day boundary documented and
     tested; due dates are markers, not schedule constraints) is a conflict; a blocked/done
     dependency that is satisfied is quiet; missing dates are not invented.
   - Render SVG lines/arrows in the axis from layout coordinates (rows/start/end are already
     pure; follow the `ConnectionsLinks` conventions for colour, markers, legend and
     selected/hover state, but do not require DOM measurements for endpoints). Show a compact
     edge badge/list for offscreen or collapsed endpoints.
   - Select a dependency to see its two items, state, dates and an explanation; include a
     filter toggle for dependencies and conflict-only.
3. **Filters, search, grouping, columns**
   - A timeline filter bar/panel: text search over titles/descriptions/work type; filters for
     board/team, owner, stage, type/category, priority, tag, health/warning flags, date range,
     has/no dates, completed toggle and “hide undated descendants” (undated work stays in the
     tray only when shown). Counts on choices where useful; clear-all; URL-encoded state.
   - Grouping/sorting: hierarchy (default for Program), initiative, board, owner, stage,
     type/category, priority, health; sort within groups by start/end/title/priority. Collapsible
     groups persist in the view state; keep guides where hierarchy is the grouping.
   - Frozen-column columns: show/hide and order optional fields (dates, board, type/category, owner,
     status/health, due/overdue, progress) with sensible fixed defaults; colour-by lens (stage
     default, health, owner, board) and a legend. Start read-only for fields; inline editing
     follows in Phase 2.
   - Local saved timeline views (same browser-only pattern as existing saved views): name,
     store filters/grouping/scale/columns/layers; apply/update/delete; share link carries the
     full state.
4. **Milestones and key dates**
   - Make the vocabulary explicit: a single-day target (start = end) is a **Milestone** point;
     due-only remains a **Due date** diamond; show labels/shape differences in the bar, legend
     and frozen row. Add a schedule-editor shortcut later to turn an item into a milestone.
   - Keep due-before-target warning and rollup/child-window conventions unchanged; make them
     filterable/lens-aware.
5. **Tests and contract**
   - Pure tests for scales/ticks/domain/anchor, dependency conflict truth table, filters and
     grouping; e2e for scale switching, keyboard zoom, filter counts/clear/URL, grouping,
     dependency legend/conflict colour, collapsed/offscreen dependency indicator and a11y.
   - OpenSpec change for timeline scales/filters/dependency reading; remove stale Portfolio
     timeline wording.

**Exit criteria:** a planner can take a 12-month Program plan, switch Day→Year, fit it, filter
it to a board or owner, see dependencies and conflicts without opening a card, and share the
exact URL; no write path is introduced yet.

### Phase 2 — Direct editing and dependency authoring (P0)

Goal: the timeline becomes a safe editor over existing work fields.

1. **One scheduling write seam**
   - Add a pure validator/action for schedule patches (start/end/due, milestone collapse) reusing
     `isIsoDay`, `targetWindowReversed`, existing `setItemFields`/bulk date semantics, item
     logging (`fieldEditEntries`) and permission/lock/read-only checks.
   - A single store action performs a schedule change or an atomic multi-item batch, updates the
     local workspace, records history per item and feeds the existing sync/offline queue; a
     refused write leaves the bar where it was and announces why. Respect presence locks,
     archived items, Viewer permissions, draft/edit states and static/local mode.
   - Local undo/redo for the last schedule action (or one-step “Undo” affordance) with tests;
     once a write is committed to sync it follows the existing queue rules.
2. **Direct manipulation**
   - Drag a span body to move both target dates by a day delta; drag start/end handles to resize;
     drag a milestone/due marker to move that date; snap to days and enforce
     `targetStartDate <= targetEndDate` (dragging through the opposite handle clamps/swaps as
     documented). Keep due marker independent from target window.
   - Drag an unscheduled row/card onto the axis to assign dates; drag a bar out to clear dates
     only via explicit action/menu (no accidental clearing on a tiny drag).
   - Hover/drag handles only for writable items; locked/archived/read-only bars stay clickable
     for details but not draggable. Pointer capture + cancellation so scrolling/pinch is not
     mistaken for a drag; touch uses a deliberate long-press lift (same gesture vocabulary as
     cards) or a date sheet, with a keyboard date popover as the non-drag path.
   - Clicking/Enter still opens the item; a small date edit popover (or double-click/context
     action) edits start/end/due/milestone without opening the whole drawer. Announce changes
     via the existing announcer.
   - Multi-select (Shift-click / marquee optional) and bulk move by delta; respect the atomic
     validation rule.
3. **Dependency authoring on the chart**
   - Hover handles at bar ends; drag blocker→dependent to add the same wait-for link the
     Relationships picker adds, using `canDepend` for cycle/self/hierarchy refusals and the same
     server/store path. Drag/select line to inspect; remove through a line control or details
     action.
   - Re-evaluate conflict colour instantly after a date move or link change; preserve existing
     Connections lens semantics and never treat a dependency line as a new storage concept.
4. **Row controls**
   - Manual row order within a group (drag name/keyboard move up/down) where grouping allows;
     collapse/expand groups with persisted view state; configurable columns become inline
     editable where the field already has an editor (owner/status via existing actions, not new
     field semantics).

**Exit criteria:** with write permission, a planner can drag a bar, resize it, move a due marker,
schedule an undated item, create a dependency, remove it, undo, go offline and sync; all
changes are logged and refused writes explain themselves. On a phone, the same date edits work
through a sheet/keyboard path without horizontal page overflow.

### Phase 3 — Scheduling intelligence (P1)

Goal: answer “what slips if this moves?” using derived math, never stored status.

1. **Schedule engine (pure)**
   - `timelineScheduling` over dated items and wait-for links (plus decomposition only for
     rollup display, not as a dependency): forward/backward pass in calendar days, earliest/latest
     start/end, total/free float, critical chain(s). Document the day model (inclusive spans,
     same-day finish/start boundary), missing dates (cannot compute; show a transparent reason),
     milestones as zero-duration points, due dates ignored for scheduling, and multiple ends.
   - Unit tests with chains, parallel branches, missing dates, satisfied/blocked links, milestones
     and cycles (graph remains acyclic).
2. **Critical path and slack lens**
   - Toggle in display options: highlight critical bars/links, draw dashed slack bars for
     non-critical items with float, legend explains the calculation and lists blockers if data
     is incomplete. Turning it on does not alter dates or warnings.
3. **Dependency reschedule/cascade**
   - Opt-in “Reschedule dependents” toggle (default off). On drag of a blocker, preview ghost bars
     for downstream dated dependents that can move; commit one atomic schedule batch. Resolve
     policy explicitly: backlog/not-started dependents move; started/done dependents stay fixed
     and show a conflict line (Linear model), or cancel the drag with a preview; modifiers let a
     reader move only the dragged item/chain. Every shifted item is validated, permission-checked
     and logged; conflicts never silently rewrite promises/due dates.
4. **Milestone mode and working time**
   - Date popover action **Single-day target** = collapse target start/end to one day (and
     drag/resize converts back to a span); no new entity for first parity. Consider standalone
     board milestones only if users need events with no work item behind them (decision).
   - Working-time display: hide weekends (visual) and optionally exclude weekends from
     duration/slack/cascade calculations; week-start setting (Monday default) and optional
     fiscal-year header labels. Holidays/time off remain out of scope until a calendar model is
     explicitly designed.
5. **Baseline comparison (decision-gated)**
   - If adopted: one named snapshot per board (or baseline list) storing each item's target
     start/end at snapshot time, rendered as grey ghost bars with drift colour and a
     restore/compare action; persisted with workspace data (migration, API/export/import) or, if
     kept view-local, explicitly labelled as this-browser-only. It is a deliberate snapshot,
     not a duplicated live plan. Start with one snapshot and measure demand before adding
     scenario branching.

**Exit criteria:** a planner can enable critical path/slack, see the chain and float, drag a
blocker with cascade preview, understand fixed started work, compare against a baseline (if
enabled), and switch weekend handling without any hidden date changes.

### Phase 4 — Reach, sharing and hardening (P2)

Goal: make the timeline comfortable at real plan sizes and shareable without weakening the
model.

1. **Sharing and export**
   - Complete view URL: board, view, scale/anchor (or fit), filters/search, grouping/sort,
     columns, colour-by, dependency/critical-path/slack/baseline flags and collapsed groups in a
     compact readable query; **Copy timeline link**; saved timeline views.
   - Read-only CSV export of the filtered visible columns; print stylesheet and PNG/SVG snapshot
     if the SVG overlay is already deterministic. Public/embed links are a separate security
     decision and not included automatically.
2. **Performance at plan scale**
   - Benchmark 200/500/1,000 rows over 1–3 years at each scale with dependencies, critical path
     and drag feedback. Measure before optimizing; then window day columns and/or offscreen rows
     while keeping label alignment and dependency hit-testing correct, memoize pure layout and
     scheduling computations, and keep pointer feedback within one animation frame.
   - Ensure Program expansion/large descendant sets do not block typing in filters.
3. **Accessibility, touch and phone**
   - Full keyboard model for move/resize/create/remove dependency, respecting the global
     shortcuts; a concise screen-reader table/summary alternative for the chart; visible focus
     rings and announcements for schedule edits; e2e keyboard path.
   - Phone: keep compact read-only chart with horizontal scroll and row focus controls; schedule editor
     through a bottom sheet with date fields/presets (Today, +1 week, clear) and milestone
     toggle; no reliance on drag; maintain the coarse-pointer audit.
4. **Optional creation on the timeline**
   - **New card/initiative here** on an empty date/group where the board's rules allow it:
     prefill target start (and end for a drag range), land in the normal creation flow/cell,
     respect parent/initiative type rules. A convenience, not required for parity.

---

## 5. Architecture and implementation notes

- **Domain first.** Extend `timelineLayout.ts` for scale-aware ticks/axis/anchor; add pure
  `timelineDependencies.ts` (edge building, conflict rule, path geometry), `timelineScheduling.ts`
  (critical path/slack/cascade proposals), `timelineFilters.ts` (search/filter/group/sort) and
  keep `programTimeline.ts` / `timelineWindows.ts` as the source of rows and child windows.
  Every rule should be testable without DOM, as the current layout already is.
- **View state.** `TimelineViewState` in `store.ts`/`store/view.ts` for the current filters,
  grouping, columns, scale, collapsed groups and lenses; durable/sharable fields in
  `lib/url.ts`; local saved timeline views in the same browser-only bucket as existing saved
  views. Keep workspace data separate from reading preferences.
- **Rendering.** Split the 1,000-line `TimelineView.tsx` into header controls, filter/display
  panel, axis/header, frozen labels, bars/milestones, dependency SVG and item/dependency
  popovers. Dependency paths can be computed from layout coordinates rather than measured from
  DOM, which survives zooming/virtualization; if interactive line hit-testing needs DOM boxes,
  cache them like `ConnectionsLinks`.
- **Writes.** Never mutate derived times directly from pointer pixels: compute integer day
  deltas in domain, produce a validated patch, then call one store action. Reuse existing date
  validation, `writeItems`, `fieldEditEntries`, history append, offline queue and server sync;
  do not create a second scheduling store. Bulk/cascade writes must be all-or-refused on
  validation/permission failure or clearly report which items were skipped according to the
  product rule chosen in Phase 2.
- **Dependency truth.** Keep one dependency truth: `ItemLink` from blocker to dependent, with
  date-overlap conflict only a view reading. Column-derived `dependencyState` remains for
  Connections/Relationships; timeline conflict is a separate date-based reading documented in
  the UI so the two never silently disagree.
- **Performance rule.** Follow the repository rule: profile before speculative windowing. The
  plan names a benchmark and a likely windowing response; it does not add virtualization just
  because the chart could grow.
- **Tests / OpenSpec.** Each phase lands as an OpenSpec change updating
  `openspec/specs/timeline/spec.md`, targeted unit tests for every pure rule, e2e coverage for
  pointer + keyboard + phone + a11y, and document updates (`docs/using.md`,
  `docs/board-types.md`, `docs/reading-a-board.md`, `AGENTS.md` where invariants are added).
  This plan does not itself change behaviour.

---

## 6. Decisions to settle before building the dependent phases

1. **Milestones:** adopt the single-day item convention + explicit schedule editor action, or
   introduce a separate board/initiative milestone record? Recommendation: start with the
   existing item (no schema), add standalone records only if real demand emerges.
2. **Cascade semantics:** default off; when on, move unstarted dependent items only, leave
   started/done fixed and show conflict, allow modifier to move a single item/chain; atomic or
   item-by-item? Recommendation: atomic validated batch with preview; refuse the drag if any
   target is uneditable rather than partially writing.
3. **Baseline storage:** workspace-persisted snapshot vs browser-local view snapshot. This is
   real data (plan vs actual), so if it ships as a board feature it should be workspace data with
   export/import and server APIs; defer until Phases 1–2 prove the need.
4. **Working days:** start with display-only weekend shading/hide; add working-day arithmetic
   only when the scheduling engine and cascade are in place, and keep calendar-day mode
   available/obvious.
5. **Scope wording:** lock Team and Program as the timeline boards; clean the legacy Portfolio
   timeline sentences out of the spec and guides.
6. **Sharing limits:** copy-link + local saved views first; public/embed links require a security
   model and are not part of parity-by-default.

---

## 7. Sources

Accessed 27 December 2026.

- **Jira Cloud:** [What is the timeline view and how do I use it?](https://support.atlassian.com/jira-software-cloud/docs/what-is-the-timeline-and-how-do-i-use-it) · [Create or remove dependencies on your timeline](https://support.atlassian.com/jira-software-cloud/docs/create-or-remove-dependencies-on-your-timeline) · [What are dependencies on the timeline?](https://support.atlassian.com/jira-software-cloud/docs/manage-dependencies-between-epics-on-the-timeline) · [What are filters on the timeline?](https://support.atlassian.com/jira-software-cloud/docs/customize-your-view-on-the-timeline) · [How can I change my timeline view?](https://support.atlassian.com/jira-software-cloud/docs/customize-your-roadmaps-view-settings) · [Jira Timeline overview](https://www.atlassian.com/software/jira/guides/basic-roadmaps/overview)
- **monday.com:** [The Gantt Chart View and Widget](https://support.monday.com/hc/en-us/articles/360015643840-The-Gantt-Chart-View-and-Widget) · [Dependencies on monday.com](https://support.monday.com/hc/en-us/articles/360007402599-Dependencies-on-monday-com) · [Critical Path for the Gantt Chart](https://support.monday.com/hc/en-us/articles/4420037448850-Critical-Path-for-the-Gantt-Chart) · [The Gantt Baseline](https://support.monday.com/hc/en-us/articles/360020978159)
- **Asana:** [Plan and execute projects with a deadline — Timeline](https://help.asana.com/s/article/plan-and-execute-projects-with-timeline) · [Managing tasks and dependencies with Timeline](https://help.asana.com/s/article/managing-tasks-and-dependencies-with-timeline) · [How to use timeline view in Asana](https://help.asana.com/s/article/timeline) · [Gantt view](https://help.asana.com/s/article/gantt-view) · [Critical path on Timeline](https://help.asana.com/s/article/critical-path-on-timeline)
- **Linear:** [Timeline](https://linear.app/docs/timeline) · [Project dependencies](https://linear.app/docs/project-dependencies) · [Display options](https://linear.app/docs/display-options) · [Milestones on the timeline (changelog)](https://linear.app/changelog/2024-02-29-milestones-on-the-timeline) · [Project dependencies (changelog)](https://linear.app/changelog/2024-08-08-project-dependencies) · [Roadmaps](https://linear.app/docs/roadmaps)
- **ClickUp:** [How to use Gantt charts for project planning](https://help.clickup.com/hc/en-us/articles/40982447293207-How-to-use-Gantt-charts-for-project-planning) · [Create and share a Gantt view](https://help.clickup.com/hc/en-us/articles/6310249474967-Create-and-share-a-Gantt-view) · [Critical Path and Slack Time](https://help.clickup.com/hc/en-us/articles/6310440099479-Critical-Path-and-Slack-Time)
