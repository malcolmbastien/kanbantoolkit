# Lean metrics and reporting

The plan for the **Flow** view: what it measures now, what to add, and what it stays out of.

## What the Flow view is now

The screen is the header reading, the two-way service-level explorer, the cycle-time scatter and its
weekly range, the cycle-time distribution, aging work, WIP and age, the cumulative flow diagram,
throughput, flow stability, and one **Forecast** panel with three readings: the service level
expectation, when the open work will be done, and how many by a date. The header card also exports
the window's delivered cards — the rows the scatter used to list — as CSV from its top-right
**Export CSV** button.

The **service level** reads both ways. Choose a confidence and it names the days; type a duration and
it names the share of the window's cards that finished within it. It can read **cycle time**
(In Progress → done) or **lead time** (committed → done), and on cycle time the chosen percentile is the
line drawn on the scatter and the distribution. The confidence, clock and window are part of the
place.

**WIP and age** draws the window a day at a time (a week at a time for the 26-week and all-history
readings): work in flight stacked by time since commitment, the total on top, and the window's
average WIP as a line. Backlog is inventory, not in flight, and Done or filed work has left the flow.
The chart is descriptive; it carries no warning threshold or score.

**Flow stability** sits beside **Throughput**, which keeps its own weekly bars. Its chart is **net
flow** — finished minus started — for each week: work above the line is clearing, work below it is
accumulating, and a negative week carries its number. A quiet week is left out of the predictability
sample rather than counted as a success. No target and no grade.

**Cycle time by week** gives each week under the scatter its own shape: the range, the middle half
and the median, with the sample count and the window median as a reference. A week with fewer than
five deliveries is drawn faintly rather than as a confident box, without a footnote under the chart,
and a week with none is a gap. Clicking a week picks its deliveries out on the scatter; the rest of
the window stays as context.

On a **program** board, **Flow** is a high-level overview of the linked workflows rather than the
team screen. Each linked cards workflow shows **In flight**, **Delivered** in the selected window,
**Lead time**, **Cycle time** and **Flow efficiency**; each linked initiatives workflow shows
**Open** committed initiatives, **In Backlog**, **Delivered** in the window, **Delivery time** and
**Oldest open**, read with the Planning view's commitment and delivery clocks. The shared 4–26-week
or all-history window is kept in the URL. Each workflow is read independently from its own board's
recorded moves and nothing is summed across workflows; the program overview has no detailed charts,
forecast or CSV export. A portfolio board has no Flow view.

The header's **Definitions** control opens **How times are measured** on demand, defining the
moments the numbers are built from: **Created** (when the card was made), **Committed** (the first
time it leaves Backlog; a card made into a committed column counts from creation), **Lead time**
(Committed → Done — the wait in Backlog is not counted), **Cycle time** (first entering In Progress
→ Done) and **Flow efficiency**. Each chart panel's info icon opens its own explanation on hover,
focus or tap instead of printing a long note under the panel title; the forecast cards keep their
trial assumptions behind the same kind of control. **Backlog health** — how many cards wait in
Backlog and how old they are — is read under the header figures, apart from every delivery figure:
backlog age is inventory health, not the team's speed.

The cycle-time dots and the throughput bars are coloured by the card's **type**, using the board's
own type colours. Each chart carries a legend naming the types in its window; the tooltip names the
type again, and so does the CSV.

<img src="img/guide/flow-view.webp" alt="The Flow view for Team Atlas: the header reading, the chosen service level on the cycle-time scatter, the weekly cycle range, and the cycle-time distribution beneath" width="1200">

*The Flow view: the window, cards flow and card type at the top, the chosen service level and the weekly shape beneath, with the distribution below them.*

The board's numbers are the sample; one card's are read in its side drawer. **Overview** keeps the
summary to three numbers — open or lead time, cycle time, and the current cell (or the day it was
delivered or filed) — with a short note only when there is blocked time or rework. **Breakdown**
opens **History**, where the stage bar and rows carry the detail: the scope, waiting/working and
finished time, flow efficiency (the active share of time since commitment), blocked time, the last move, the board's p85 when the sample can carry it, and any
caveat about a short log. The drawer reads the whole log rather than the first page, and scopes the
reading to the board it is open on. An initiative is read from the work below it instead: progress, items
done, open age, the distribution of that work, its oldest open item and a conditional line
for health or movement. It has no cycle of its own. The drawer's own description is in
[`reading-a-board.md`](reading-a-board.md#the-side-drawer).

Three things were built and then removed when the screen was narrowed: **blocked work**, **Little's
Law**, and the **data-quality section**. The **CSV export** went with them, and came back once the
per-card table under the scatter went: the file is where those rows live now. A row marked *removed*
in the phase tables is history, not scope. WIP by column and the per-card forecast
remain unbuilt, in Phase 3.

## Initiative planning

The **Planning** view is the lighter, initiative-level companion to Flow. It lives on a team or
program board and reads that board's own top-level initiatives, archived completed ones included,
with each initiative's leaves followed across boards. It is not card Flow with another filter: an
initiative's delivery is slower, so the grain is a **four-week period** and the windows are 6, 12
or 24 periods, or all recorded history capped at two years. A board may also filter by its own
initiative kinds.

The clocks are derived from the same recorded moves and fixed stages:

- **Committed** is the first time any leaf below the initiative leaves Backlog (or creation, when
  created straight into a committed column). A no-work initiative reads its own placement and moves.
- **Delivered** is when the last leaf reaches Done; an archived completed initiative stays in the
  sample and its Done stamps supply the date. A discarded initiative is not a delivery.
- **Delivery time** is committed → delivered in days. The view shows its median, p85 and p95 with
  the sample count, a one-week distribution, delivered throughput per four-week period and both the
  open and delivered initiative lists — every row opens the item panel.

Two seeded Monte Carlo forecasts (5,000 trials) share the delivered-per-period sample. **When all
open initiatives are done** draws periods with replacement until the open scope is consumed,
reporting p50/p85/p95 dates. **How many can we deliver by a date** draws a period count for the time
until a chosen date (a partial final period enters in proportion to its share) and reports the count
deliverable at 50%, 85% and 95% confidence plus the chance of delivering at least a planned count.
A shared scope control optionally adds Backlog initiatives to the open scope. Forecasts refuse below
**4 periods and 3 delivered initiatives**, and a date not after today, naming what is missing.
Each open row shows a likely-finish reference — commitment plus the window's p50/p85 delivery time —
and says when a mark is already past rather than moving a date into the future.

Nothing is stored or written: no initiative status, estimate, target or forecast snapshot. The
instance reads workspace-wide moves through `GET /api/workspace/movements` so leaves on another
board still carry their clocks; a static build and the demo use their local copies. The separate
Planning view does not change a team board's cards Flow; a program board's Flow uses the same
initiative delivery clocks for its linked initiatives workflows at overview grain, and the richer
portfolio/program rollup ideas below remain separate future work.

## What the references agree on

**Troy Magennis / Crisp — forecasting and coaching with data.** Percentiles and ranges, not single
numbers; a *balanced* dashboard that improves the system rather than one metric. Forecast duration,
capacity and scope from history where it exists, and with range estimates where it does not. Keep
dependencies and queues in view: they are what make delivery uncertain.

**Planview LeanKit — measuring and reporting.** WIP, queues, blockers, lead time, cycle time,
throughput, Little's Law, and the cumulative flow diagram. Blockers are the easiest useful metric
for a new team: count them *and* measure how long they last. A CFD answers several questions at
once — WIP now, approximate lead time by horizontal distance, throughput by the slope of Done.

**Kanbanize / Businessmap — kanban analytics.** CFD, cycle time scatterplot, cycle time histogram,
throughput histogram, aging WIP, flow efficiency, blocker clustering, and Monte Carlo for "when will
it be done" and "how many by then". Service level expectations are read from the cycle-time
distribution at 85% and 95%.

**JiraMetrics — data-quality first, and two chart details.** Its reports open with a Data Quality
section, tried here and later removed: the screen is for flow, not for auditing the board. What
remained is the aging line at the 85th percentile of completed work and the scatter's y-axis cap at
a high percentile, so the tail does not squash the bulk. A trend line on a scatter is descriptive,
not predictive.

**What this plan takes from that.** The additions that pay first are the distribution (scatter and
histogram) and aging work. Forecasting comes next. Flow efficiency is read off the lane marking:
lanes are marked Queue or Active (unmarked Backlog and Not Started default to Queue; later stages to Active), the mark is stamped on each move, and
efficiency is the unblocked Active share of the time since commitment (blocked time counts as
waiting), median across the delivered sample.

## Rules the work follows

1. **Derived, never stored.** Every number comes from the item log, placements, lanes and flows that
   already exist. No snapshot table, no nightly rollup, no target to keep in step.
2. **The stage is the stable grain.** A team renames and splits columns; the four stages do not
   move. Column-level history is used only where a log entry carries a lane id, and the queue/active
   kind is stamped on the move for the same reason — a lane re-marked tomorrow does not rewrite the
   past it is measured from.
3. **A percentile carries its sample.** Every figure shows `n`, and thin history says so in words
   rather than drawing a confident line.
4. **No new data entry.** Nothing asks a person to estimate size, score a card, or classify work.
   If a metric needs data the board does not already record, it waits for a deliberate model change.
5. **Read-only.** There are no targets, no red/green scores and no generated narrative. A chart is
   the report.
6. **One screen.** No report builder, no saved report definitions, no per-person metrics. The
   controls are the window, the flow filter, the card-type filter, and the inputs the planning
   readings need.
7. **Accessible and dependency-free.** Inline SVG and the existing bar primitives, no chart library.
   Each chart has a sentence summary, the distributions keep a table of their numbers for a screen
   reader, and type colour is never the only channel: every chart that uses it names the type in a
   legend, a tooltip and its accessible label. The scatter's per-card rows are the CSV export's job.
8. **The first download does not grow.** `metrics.ts` is imported by the lazy Flow screen only, so
   additions belong there and must stay there.
9. **Balanced, not one number.** Every phase pairs a speed reading with a waiting one — cycle time
   with aging, throughput with WIP — so a team cannot improve one by moving the cost somewhere the
   screen does not show.

## Phase 1 — Make the current view honest and useful

No schema change. One pull request per line, or two small ones.

| # | What | Why | Size |
| --- | --- | --- | --- |
| 1.1 | **Range, flow and type controls.** 4, 8, 12, 26 weeks or all history (default 12); all cards flows or one; all card types or one. Kept in the URL (`range`, `flow`, `type`) so a link shows the same reading. | The board can carry several flows and several types now, and 8 weeks is a guess. Sharing a reading is how a team discusses it. | S |
| 1.2 | **Distribution summary.** p50, p85 and p95 for lead and cycle, each with `n`; keep in flight and delivered. A one-line definition behind each label. | Percentiles are the SLE language the references use; the current median + p85 is almost there. | S |
| 1.3 | **Cycle time scatterplot.** One dot per delivered card, x = completion date, y = cycle days; p50/p85/p95 lines; hover says the card and its dates; click opens the card. The y axis caps at p98, with the rest drawn as a count above an axis break so the long tail cannot squash the bulk. No trend line by default. | Outliers are the story, and a scatter is the cheapest way to see them. A straight trend line over a scattered cloud looks more certain than it is. | M |
| 1.4 | **Aging work.** Open cards in the selected flow **and the selected columns** — the checkboxes offer Backlog (off by default), Not Started and In Progress — oldest first: card, its type and status as pills, time in that column, and **time since commitment** — with the cycle-time p85 drawn as the reference line. A card past the line has been in flight longer than 85% of the work the team finished. Click opens the card. | The most actionable lean metric is "what is old right now", and the data is already there (`laneEnteredAt` and the last move). The line belongs on time since commitment, not time in the column, or it compares two different clocks. | M |
| 1.5 | **Blocked work** *removed*. Cards blocked now, days blocked so far; in the window, total blocked days, median and p85 blocked duration, and the five most common blocker reasons. | Blocked time is invisible in lead time, and the log already has both ends of every interval. | S–M |
| 1.6 | **The two histograms.** Cycle time in day buckets and weekly throughput counts, with the p50/p85 markers on the cycle one. | The shape a median hides; also shows whether "done" arrives in batches. | S–M |
| 1.7 | **Little's Law check** *removed*. Average WIP ÷ throughput = implied cycle time, shown beside the measured cycle time. | One sentence that teaches the relationship, and a check that the two panels agree. | S |
| 1.8 | **Thin data, said plainly.** "Not enough delivered cards" states instead of empty charts, and thin samples are named where they are read; no provenance or history-coverage filler line sits under the header. | The individual panels say thin history where it matters instead of a header line nobody reads. | S |
| 1.9 | **Data quality** *removed*. A short section under the header with counts and links: moved backwards, moved back to Backlog after commitment, changed after Done, finished before it started, created outside Backlog, done with open children or checklist items, and cards placed on more than one board. Each names what it means and never blocks a chart. | JiraMetrics' lesson: the charts are only as good as the data, and the reader should know where the process bends the model. | S–M |

**Ends with:** a team can open Flow for a chosen quarter and flow, see the shape of its cycle time,
find the cards that are old today, and click any of them. No migration, no new field.

## Phase 2 — Forecast from the same history

Still no schema change.

| # | What | Why | Size |
| --- | --- | --- | --- |
| 2.1 | **Service level expectation.** "85% of delivered cards took N days or less", with a 50/85/95 selector, from the same cycle-time sample. | The simplest useful planning number, and it is already a percentile. | S |
| 2.2 | **When all open cards are done.** Monte Carlo over weekly throughput: draw weeks with replacement until the remaining cards are consumed, 5,000 trials, answer p50/p85/p95 dates. The open count is every card still in play in the selected flow (or all flows), excluding Backlog; the **Forecast scope** control above both forecast questions adds the Backlog cards to both, and the service level never reads it. | The question people actually ask, answered as a range rather than a date. | M–L |
| 2.3 | **Chance all open cards are done by a date.** The same trials, read the other way: probability that N or more of the open cards finish by a chosen date. | The fixed-date counterpart for a release or a quarter. | S (shares the simulation) |
| 2.4 | **The assumptions, available on demand.** Scope stays fixed; the future resembles the sampled weeks; weekly grain; dependencies and batch size are not modelled. Re-forecast when scope changes. | A range without its assumptions is a promise the data cannot keep. | S |
| 2.5 | **The rows behind the charts** *removed*. A CSV of delivered cards with created, committed, done, lead, cycle and blocked days for the window. | A team that wants a spreadsheet should not have to scrape the screen, and it fits the existing board CSV. | S |

Minimums before forecasting: at least 4 weeks in the window and at least 8 delivered cards. Below
that the screen says what is missing and shows nothing else. Range estimates are not built: a typed
range would be a second source of truth beside the board.

<img src="img/guide/flow-planning.webp" alt="The panels above Planning — cumulative flow, throughput and flow stability — then the service-level controls, the forecast range and the chance of a number by a date" width="1200">

*The Forecast panel reads the same window and throughput three ways: the service level of the past,
the forecast range for the open scope, and the chance of a number by a date. The two forecasts share
one **Forecast scope** control above them — **Include N cards in Backlog** names the cards it would add to both — and
the service level sits beside it, unaffected.*

**Ends with:** "at this pace, this scope is done between these two dates, with this confidence" — and
the evidence to argue with it on the same screen.

## Phase 3 — Only if teams ask

These are real lean metrics, but each costs something the plan above avoids.

- **WIP by column.** How much time each column spent at each WIP level, with the configured limit
  drawn on it — JiraMetrics' `wip_by_column_chart`. The lane ids in the log make it possible. It
  shows the limit and does not recommend one: a few months of data cannot support advice.
- **A single-item forecast.** "Days likely remaining" for an aging card, from how long work
  historically took to cross the columns that remain (JiraMetrics' aging-table forecast). It is a
  per-card version of the scope forecast, and it refuses when the card is already older than the
  percentile it would use.
- **Blocker clustering by category.** Today a blocker's reason is free text. Clustering by exact
  text (case-insensitive) is cheap and belongs in 1.5; real categories need a small, fixed list or
  a tag convention, which is data entry we are not adding yet.
- **Breakdowns.** Cycle time by card type, assignee or tag; aging by owner. Useful once the base
  panels are trusted. Keep it to a grouping selector on the scatter.
- **Portfolio rollups.** The program and portfolio boards already roll up initiatives, and the
  separate **Planning** view reads a board's own initiative delivery history and forecasts. A
  program board's Flow compares each linked workflow at a high level without mixing their samples;
  a blended cross-team score or portfolio-level rollup belongs with the portfolio surfaces, not here.

## Deliberately not planned

- A custom report builder, dashboard designer or scheduled email reports.
- Stored metric snapshots, a warehouse, or a second database for analytics.
- Story points, estimates or any size field; the board counts issues and the rollups are issue
  counts.
- Burn-down or velocity charts; they assume a fixed scope and a sprint, and this board does not.
- An AI-written summary of the charts. The project does not send work to a model.
- Individual performance metrics, or a single blended score across teams. Both punish the wrong
  behaviour; the program overview compares whole workflows separately and never sums them into one
  ranking.

## The model and the functions

All of it lives in `src/domain/metrics.ts`, pure and unit-tested. The existing shapes stay:

- `FlowRecord` — one card's history as stage moves (`startedIn`, `moves`), created, resolved and
  archived times.
- `stageAt`, `committedAt`, `inFlightAt` — the clocks everything else reads.

Add, in roughly this order:

| Function | Answers | Notes |
| --- | --- | --- |
| `windowOf(range, now)` | the start of the window | `range` is weeks or `'all'` |
| `withinWindow(records, window)` | delivered/created-in-window records | documented inclusive/exclusive boundaries |
| `stageSpans(record)` | days per stage, in order | from `moves`; last span open until now |
| `aging(records, now)` | open cards with column, days in column, days since commitment | `laneEnteredAt`, else the last move, else created |
| `histogram(values, width)` | buckets with counts | whole days for cycle time, counts for throughput |
| `sampleStats(values)` | `n`, min, p50, p85, p95, max | one place for percentile rules |
| `averageWip(records, buckets)` | mean in-flight count | already derivable from `cumulativeFlow` |
| `forecast(remaining, weeklyThroughput, opts)` | p50/p85/p95 weeks and a by-date probability | seeded PRNG, fixed 5,000 trials, deterministic in tests |

Rules that need writing down and testing:

- A card created before the window but delivered inside it counts toward lead and cycle for that
  window; a card delivered before it does not.
- Moving a card out of Done clears `resolvedAt`; it is open again and leaves the delivered sample.
- A card archived mid-flight leaves WIP and the CFD from that point, but stays in the past it was
  part of. A card archived from Done stays delivered.
- Days are elapsed milliseconds divided by 86,400,000. No timezone, no calendar days, no DST.
- A forecast with zero throughput in every sampled week has no answer; say so instead of dividing
  by zero.

## Screens and interaction

- **One toolbar** above the panels: range, flow, and the definition of the four headline numbers.
- Panels in the current visual language: white card, uppercase title, one line of explanation.
  Charts use the shared stage palette (`STAGE_STACK`), the root columns' Slate, Blue, Violet and Emerald hues and the same four colours as initiative progress bars; no new palette.
- Every dot and every aging row opens the card panel.
- The empty and thin states are sentences, not blank axes: what is missing, and what would make it
  appear.
- URL: `?board=<id>&view=flow&range=12w&flow=<flowId>`. Unknown values fall back to the defaults,
  the same way the rest of `lib/url.ts` treats a bad place.
- Accessibility: each chart carries a summary sentence and a `<details>` table with the same
  numbers; controls are labelled; nothing is encoded by colour alone.

## Tests and the gates

- **Unit (`src/domain/metrics.test.ts`).** Hand-built logs with exact answers: lead and cycle at
  window edges; a card moved back out of Done; a card with no move history and no `laneEnteredAt`;
  percentiles on 1, 2 and many samples; histograms; forecast determinism and its refusal below the
  minimums.
- **E2E.** The range and flow controls change the numbers; a scatter dot and an aging row open the
  card; a thin board says so; the Flow screen passes the existing accessibility sweep.
- **Gates.** `npm run typecheck`, `npm test`, `npm run lint`, `npm run scan`,
  `npm run docs:check`, `npm run test:e2e`. The Flow screen is a lazy chunk.

## Order and effort

| Step | Depends on | Effort |
| --- | --- | --- |
| 1.1 range and flow | — | 0.5 day |
| 1.2 summary with p50/p85/p95 | 1.1 | 0.5 day |
| 1.3 scatter | 1.1 | 1 day |
| 1.4 aging | 1.1 | 1 day |
| 1.5 blocked *removed* | 1.1 | 1 day |
| 1.6 histograms | 1.2 | 1 day |
| 1.7 Little's Law *removed* | 1.2, 1.6 | 0.5 day |
| 1.8 thin states | 1.1–1.7 | 0.5 day, spread |
| 1.9 data quality *removed* | 1.1 | 1 day |
| 2.1 SLE | 1.2 | 0.5 day |
| 2.2–2.3 Monte Carlo | 2.1, 1.6 | 2 days |
| 2.4 assumptions | 2.2 | 0.5 day |
| 2.5 CSV *removed* | 1.1 | 0.5 day |

Phase 1 is about a week of work; Phase 2 is two to three days.

## Decisions taken, and the ones still open

Taken:

- **Lead starts when the card leaves Backlog** — the team's commitment point. That matches
  Planview's commitment-point framing, not "work started", and the screen says which. The wait in
  Backlog before commitment is read as backlog health, never charged to the team's lead time.
- **Lead is committed → done; cycle is first entering In Progress → done.** One definition each,
  everywhere. A card delivered without entering In Progress has a lead time and no cycle time.
- **Flow efficiency is the unblocked Active share since commitment.** Lanes are marked Queue or Active;
  unmarked Backlog and Not Started default to Queue and In Progress and Done to Active. The mark is
  stamped on moves, so the reading holds for history recorded since lanes could be marked, and
  earlier moves read as Active, the old default. Template lanes carry the same mark, so a board made
  from a template starts with its queues marked.
- **The service level is read both ways.** A confidence gives a duration; a duration gives the
  share of the same sample. The chosen percentile replaces the fixed p85 line on the cycle-time
  charts, with the median kept as context. A lead-time reading does not draw a line on the cycle
  charts, because the two clocks are not the same measurement.
- **The weekly cycle band is descriptive.** It carries no trend line; a week is a shape, not a
  forecast. Clicking a week picks its deliveries out on the scatter rather than changing the window.
- **Aging is time in the current column**, falling back to the last stage move when a lane stamp is
  missing.
- **The forecast is weekly and scope-based**, not per-card. Per-card forecasting needs size, and
  this board does not have a size.
- **The window defaults to 12 weeks**, with all history available for small boards.
- **The aging line compares time since commitment with completed cycle time.** Time in the current
  column is shown as a separate fact.

Open, to settle before Phase 2:

- Should the forecast scope default to committed work only, or to everything open including
  Backlog? (Recommendation: committed, with a checkbox for all open.)
- Is a 12-week default too long for a fast board, or too short for a slow one? The range control
  makes this cheap either way; a first run could pick by sample size.


## Further reading

- Troy Magennis, *Forecasting and Coaching Using Data* (Crisp, 2019):
  <https://www.crisp.se/kurser/forecasting-and-coaching-using-data-november-6-2019>
- Focused Objective, *Team Dashboard*: <https://focusedobjective.com/team-dashboard>
- Planview, *AgilePlace's New Speed Report*:
  <https://blog.planview.com/leankits-new-speed-report/>
- Planview, *Measuring and Reporting with Planview AgilePlace*:
  <https://blog.planview.com/measuring-and-reporting-with-leankit/>
- Planview, *Lean Metrics to Improve Flow*:
  <https://www.planview.com/resources/articles/lean-metrics-improve-flow/>
- Kanbanize / Businessmap, *Introduction to Kanban Metrics and Reporting*:
  <https://businessmap.io/kanban-resources/kanban-analytics>
- JiraMetrics, *Charts*, *Probabilistic Forecasting* and the *Quality Report*:
  <https://jirametrics.org/charts/>, <https://jirametrics.org/forecasting/>,
  <https://jirametrics.org/data_quality/>
