import { DELIVERY_STAGES, DISCOVERY_STAGES, STAGE_LABELS } from './lanes'
import { demoWorkspace } from './demo'
import type { BoardActivityEvent, Edge, FlowState, Item, ItemLink, ItemLogEntry, Lane, Objective, Period, Placement, Stage } from './types'

export { BUILT_IN_TEMPLATES } from './demo'

/**
 * The demo: what a client sees when they open the app, and what **Reset** puts back.
 *
 * The boards live in `demo.ts`, shared with the fixture the tests run against. The work here is a
 * small, coherent company — *Meridian* — with one portfolio, three programme altitudes and two
 * engineering teams. Every board has a category and labels, and together they carry open and
 * delivered initiatives, cards, discovery options and dependencies so every view, flow reading
 * and report has a story to tell on a first visit.
 *
 * The imperfections are deliberate, because tidy boards demonstrate nothing:
 * - Atlas waits on Nova for the identity platform — the boundary workflow and its dependency risk.
 * - Work is blocked in backlog and in flight, some cards are overdue, stale or unowned, and one
 *   initiative has nothing under it yet.
 * - Two root outcomes serve no OKR and one objective is served by nothing — the strategy map's
 *   coverage gaps.
 * Delivered work is spread across both teams and all three programmes, recent enough for Flow and
 * Planning to forecast from real history.
 */

/** The demo's own "today". Everything in the demo is placed relative to it, not to the wall clock. */
export const SEED_TODAY = Date.UTC(2026, 9, 15, 9, 0, 0)
const T = SEED_TODAY
const DAY = 86_400_000

/** A day, `n` days before the demo's today. */
const ago = (n: number) => T - n * DAY
/** An ISO date `n` days from today — negative for something already past. */
const day = (n: number) => new Date(T + n * DAY).toISOString().slice(0, 10)

export function createSeed(): FlowState {
  const { users, issueTypes, boards, flows, lanes, boardTemplates, boardCategories, boardLabels, lob, del, p, a, n } = demoWorkspace()

  // A board's own vocabulary for its initiatives — deliberately per board, and deliberately not
  // everywhere: the value stream says how the work is shaped, and the two team boards have none at
  // all, which is what "None is the only option" looks like in practice. A portfolio defines none:
  // it holds no initiatives of its own, so it has no vocabulary for them.
  const categoriesFor = (boardId: string, defs: [string, string][]) => {
    const made = defs.map(([name, color]) => ({ id: `category-${boardId}-${name.toLowerCase()}`, name, color }))
    const board = boards.find((b) => b.id === boardId)!
    board.initiativeCategories = made
    return new Map(made.map((c) => [c.name, c.id]))
  }
  const streamCategories = categoriesFor('b-portfolio', [
    ['Workstream', '#0ea5e9'],
    ['Enabler', '#64748b'],
  ])

  // Tags, the other half of a board's own vocabulary: a set on any item rather than a choice, and
  // the same word on two boards is two different tags — which is the point of them being per board.
  const tagsFor = (boardId: string, defs: [string, string, string?][]) => {
    const made = defs.map(([name, color, icon]) => ({
      id: `tag-${boardId}-${name.toLowerCase()}`,
      name,
      color,
      ...(icon ? { icon } : {}),
    }))
    const board = boards.find((b) => b.id === boardId)!
    board.tags = made
    return new Map(made.map((t) => [t.name, t.id]))
  }
  const atlasTags = tagsFor('b-atlas', [
    ['security', '#f43f5e', 'shield'],
    ['tech-debt', '#64748b', 'wrench'],
    ['customer-facing', '#0ea5e9'],
  ])
  const novaTags = tagsFor('b-nova', [
    ['security', '#f43f5e', 'shield'],
    ['data', '#8b5cf6'],
  ])

  const items: Item[] = []
  const placements: Placement[] = []
  const edges: Edge[] = []
  const links: ItemLink[] = []

  /**
   * Who made the demo's work: a small fixed rule rather than a hand-written name on forty items, so a
   * picture of the product does not change between reloads. Cards are the engineer's, initiatives the
   * product lead's — the two people a reader of this demo is most likely to meet in the panel.
   */
  const creatorOf = (id: string) => (id.startsWith('init-') ? 'u-mb' : 'u-rk')

  const item = (id: string, title: string, typeId: string, extra: Partial<Item> = {}) =>
    items.push({ id, title, typeId, createdAt: ago(60), createdById: creatorOf(id), ...extra })

  const place = (itemId: string, boardId: string, laneId: string, enteredAt?: number) =>
    placements.push({ id: `pl-${itemId}`, boardId, itemId, laneId, ...(enteredAt ? { laneEnteredAt: enteredAt } : {}) })

  const edge = (kind: Edge['kind'], from: string, to: string) => edges.push({ id: `e-${edges.length + 1}`, kind, from, to })
  const decompose = (parent: string, children: string[]) => children.forEach((child) => edge('decomposition', parent, child))
  const link = (n: number, from: string, to: string, extra: Partial<ItemLink> = {}) => links.push({ id: `lnk-${n}`, from, to, ...extra })

  /**
   * A card's history, derived from where it ended up rather than hand-written: created, then the
   * stages it crossed to get there, spread evenly between the two. A demo card therefore cannot
   * carry a history that disagrees with its column — and Flow, the timeline and the age cue all
   * read the same arrival stamp.
   */
  const journey = (id: string, boardId: string, created: number, arrived: number, stage: Stage): ItemLogEntry[] => {
    const log: ItemLogEntry[] = [{ id: `${id}-l1`, at: created, kind: 'created', by: creatorOf(id) }]
    const journeyStages: Stage[] = [...DISCOVERY_STAGES, ...DELIVERY_STAGES]
    const end = journeyStages.indexOf(stage)
    const steps = end >= 0 ? journeyStages.slice(0, end + 1) : []
    for (let i = 1; i < steps.length; i++) {
      log.push({
        id: `${id}-l${i + 1}`,
        at: Math.round(created + ((arrived - created) * i) / (steps.length - 1)),
        kind: 'moved',
        note: `${STAGE_LABELS[steps[i - 1]]} → ${STAGE_LABELS[steps[i]]}`,
        boardId,
        fromStage: steps[i - 1],
        toStage: steps[i],
      })
    }
    return log
  }

  /**
   * A card and its cell in one call: `created` and `arrived` are days ago, and the stage comes
   * from the column it sits in — so a card's journey, its age and its status cannot drift apart.
   */
  const card = (
    id: string,
    title: string,
    typeId: string,
    boardId: string,
    lane: Lane,
    stage: Stage,
    created: number,
    arrived: number,
    extra: Partial<Item> = {},
  ) => {
    const at = ago(arrived)
    item(id, title, typeId, {
      createdAt: ago(created),
      log: journey(id, boardId, ago(created), at, stage),
      ...(stage === 'done' ? { resolvedAt: at } : {}),
      ...extra,
    })
    place(id, boardId, lane.id, at)
  }

  /* ---------------------------------------------------------------- *
   * The strategy, the line of business and delivery — the top of the
   * chain. Objectives attach to the root outcomes; everything below
   * inherits through the decomposition.
   * ---------------------------------------------------------------- */

  item('init-revenue', 'Recurring revenue engine', 't-initiative', {
    assignees: ['u-mb'],
    targetStartDate: '2026-10-01',
    targetEndDate: '2027-03-31',
  })
  item('init-margin', 'Gross margin programme', 't-initiative', { assignees: ['u-ds'], targetEndDate: '2027-06-30' })
  // Serves no OKR on purpose: the coverage gap a strategy map is for.
  item('init-trust', 'Enterprise trust', 't-initiative', { assignees: ['u-jt'], targetEndDate: '2027-01-31' })

  item('init-selfserve', 'Self-serve growth', 't-initiative', { assignees: ['u-mb'], targetEndDate: '2027-02-28' })
  item('init-consolidation', 'Platform consolidation', 't-initiative', { assignees: ['u-ds'], targetEndDate: '2027-05-31' })

  item('init-checkout', 'Checkout & billing', 't-initiative', { assignees: ['u-ds'], targetEndDate: '2027-01-31' })
  item('init-data', 'Data platform', 't-initiative', { assignees: ['u-lm'], targetEndDate: '2027-04-30' })

  item('init-journey', 'Onboarding journey', 't-initiative', { assignees: ['u-mb'], targetEndDate: '2026-12-31' })
  item('init-reliability', 'Reliability programme', 't-initiative', { assignees: ['u-rk'], targetEndDate: '2027-02-28' })
  item('init-sso', 'Enterprise SSO', 't-initiative', { assignees: ['u-jt'], targetEndDate: '2026-12-15' })

  decompose('init-revenue', ['init-selfserve'])
  decompose('init-margin', ['init-consolidation'])
  decompose('init-selfserve', ['init-journey', 'init-checkout'])
  decompose('init-consolidation', ['init-reliability', 'init-data'])
  decompose('init-trust', ['init-sso'])

  /* ---------------------------------------------------------------- *
   * Team Atlas — a refined flow, four initiatives, and a dependency
   * that reaches across to Team Nova.
   * ---------------------------------------------------------------- */

  // An initiative carries a deadline as readily as a card does: the promise is one day, and the
  // target window beside it is the plan.
  item('init-signup-redesign', 'Signup redesign', 't-initiative', {
    assignees: ['u-mb', 'u-rk'],
    targetEndDate: '2026-12-31',
    dueDate: day(20),
  })
  item('init-trial', 'Trial experience', 't-initiative', { assignees: ['u-lm'], targetEndDate: '2027-01-31' })
  item('init-billing', 'Billing migration', 't-initiative', { assignees: ['u-ds'], targetEndDate: '2027-02-28' })
  item('init-slo', 'SLOs & error budgets', 't-initiative', { assignees: ['u-rk'] })

  decompose('init-journey', ['init-signup-redesign', 'init-trial'])
  decompose('init-checkout', ['init-billing'])
  decompose('init-reliability', ['init-slo'])

  card('st-signup-screens', 'Design the signup screens', 't-story', 'b-atlas', a.done, 'done', 62, 40, {
    assignees: ['u-rk'],
    priority: 'medium',
  })
  card('st-signup-rebuild', 'Rebuild the signup form', 't-story', 'b-atlas', a.dev, 'inProgress', 30, 6, {
    assignees: ['u-rk', 'u-mb'],
    priority: 'high',
    description: 'One page, one field at a time.\n\nAcceptance: works on a phone, measured, and behind a flag.',
    checklist: [
      { id: 'cl-form-1', text: 'Form markup and validation', done: true },
      { id: 'cl-form-2', text: 'Wire up the API call', done: true },
      { id: 'cl-form-3', text: 'Error states', done: false },
      { id: 'cl-form-4', text: 'Analytics events', done: false },
    ],
  })
  card('st-signup-validation', 'Signup validation on retry', 't-bug', 'b-atlas', a.test!, 'inProgress', 12, 3, {
    assignees: ['u-mb'],
    priority: 'high',
    targetStartDate: day(-6),
    targetEndDate: day(-1),
    dueDate: day(-2),
  })
  card('st-enterprise-sso', 'Add SSO for enterprise tenants', 't-story', 'b-atlas', a.dev, 'inProgress', 21, 5, {
    assignees: ['u-jt'],
    priority: 'urgent',
    blocked: true,
    blockedReason: 'Waiting on the identity contract',
    targetStartDate: day(3),
    targetEndDate: day(24),
  })
  card('st-pricing-cache', 'Cache the pricing catalogue', 't-task', 'b-atlas', a.dev, 'inProgress', 16, 2, {
    // In progress with nobody on it: the one state that makes "Unassigned" a finding.
  })
  card('st-payment-retries', 'Payment retries on soft decline', 't-story', 'b-atlas', a.test!, 'inProgress', 24, 4, {
    assignees: ['u-ds', 'u-mb'],
    priority: 'urgent',
    targetStartDate: day(-10),
    targetEndDate: day(4),
    dueDate: day(4),
    checklist: [
      { id: 'cl-retry-1', text: 'Retry on a soft decline only', done: true },
      { id: 'cl-retry-2', text: 'Back off between attempts', done: false },
    ],
  })
  card('st-invoice-numbering', 'Migrate invoice numbering', 't-story', 'b-atlas', a.ns, 'committed', 19, 9, {
    // Nobody on it yet, and overdue: not-started work may wait for an owner, but the promise has passed.
    targetStartDate: day(-8),
    targetEndDate: day(-3),
    dueDate: day(-3),
  })
  card('st-coupon-retire', 'Retire the legacy coupon service', 't-task', 'b-atlas', a.ns, 'committed', 26, 11, {
    assignees: ['u-ds'],
    blocked: true,
    blockedReason: 'Needs a decision on grandfathered pricing',
    targetEndDate: day(31),
  })
  card('st-usage-billing', 'Add usage-based billing events', 't-story', 'b-atlas', a.backlog, 'ideas', 8, 8, {
    assignees: ['u-ds'],
    priority: 'high',
    targetEndDate: day(45),
    // Uncommitted work can still be promised for a day — a Backlog card is planned, not forgotten.
    dueDate: day(30),
  })
  card('st-pricing-experiment', 'Split the pricing experiment framework', 't-spike', 'b-atlas', a.backlog, 'ideas', 9, 9, {
  })
  card('st-trial-funnel', 'Instrument the trial funnel', 't-story', 'b-atlas', a.backlog, 'ideas', 6, 6, {
    assignees: ['u-lm'],
    priority: 'medium',
    targetEndDate: day(14),
  })
  // Team Atlas' support queue — the board's second cards flow. One waiting, one under way, one
  // answered, so the flow reads as a flow rather than as an empty second column set.
  card('st-triage-request', 'Triage the inbound request', 't-task', 'b-atlas', a.support!.backlog, 'committed', 5, 5, {
    assignees: ['u-lm'],
    priority: 'medium',
  })
  card('st-reproduce-report', 'Reproduce the customer report', 't-bug', 'b-atlas', a.support!.ip, 'inProgress', 4, 2, {
    assignees: ['u-ds'],
    priority: 'high',
  })
  card('st-answer-customer', 'Answer the customer', 't-story', 'b-atlas', a.support!.done, 'done', 9, 3, {
    assignees: ['u-lm'],
  })

  /**
   * The delivery history behind the demo's Flow view: ten finished cards, filed away, spread over
   * ten weeks. They are deliberately not decomposed into an initiative and not attributed to an
   * objective — they are the team's past, not a change to today's rollups — and archived cards do
   * not appear in a lane's count. The forecast needs a real weekly sample, and a first visit should
   * see its answer rather than an apology about thin history.
   */
  const delivered = (id: string, title: string, typeId: string, created: number, arrived: number, assignees: string[]) =>
    card(id, title, typeId, 'b-atlas', a.done, 'done', created, arrived, {
      assignees,
      archived: true,
      archivedAt: ago(arrived - 2),
    })

  delivered('st-history-pricing', 'Ship the pricing page', 't-story', 33, 21, ['u-rk', 'u-lm'])
  delivered('st-history-flags', 'Cache the feature flags', 't-task', 40, 28, ['u-ds'])
  delivered('st-history-payload', 'Reduce the signup payload', 't-task', 47, 35, ['u-rk'])
  delivered('st-history-banner', 'Retire the old banner', 't-task', 54, 42, ['u-lm'])
  delivered('st-history-rounding', 'Fix invoice rounding', 't-bug', 61, 49, ['u-ds'])
  delivered('st-history-usage', 'Add the usage report', 't-story', 68, 56, ['u-ds', 'u-rk'])
  delivered('st-history-search', 'Speed up the search index', 't-task', 75, 63, ['u-rk'])
  delivered('st-history-webhooks', 'Clean up the webhook queue', 't-bug', 82, 70, ['u-ds'])
  delivered('st-history-billing', 'Document the billing API', 't-story', 89, 77, ['u-lm'])
  delivered('st-history-checkout', 'Tune the checkout retry', 't-task', 96, 84, ['u-rk'])

  card('st-rate-limit-msg', 'Rate limit messaging', 't-story', 'b-atlas', a.done, 'done', 70, 44, {
    assignees: ['u-rk'],
    archived: true,
    archivedAt: ago(43),
  })

  decompose('init-signup-redesign', ['st-signup-screens', 'st-signup-rebuild', 'st-signup-validation'])
  decompose('init-trial', ['st-pricing-experiment', 'st-trial-funnel'])
  decompose('init-billing', ['st-coupon-retire', 'st-invoice-numbering', 'st-payment-retries', 'st-pricing-cache', 'st-usage-billing'])
  decompose('init-slo', ['st-rate-limit-msg'])

  /* ---------------------------------------------------------------- *
   * Team Nova — the identity platform Atlas is waiting on, and the
   * data work underneath the margin programme.
   * ---------------------------------------------------------------- */

  item('init-identity', 'Identity platform', 't-initiative', { assignees: ['u-jt', 'u-ds'], targetEndDate: '2026-12-15' })
  item('init-audit', 'Audit & compliance', 't-initiative', { assignees: ['u-lm'], targetEndDate: '2027-01-31' })
  item('init-lakehouse', 'Lakehouse cutover', 't-initiative', { assignees: ['u-ds'], targetEndDate: '2027-03-31' })
  item('init-observability', 'Observability', 't-initiative', { assignees: ['u-rk'], targetEndDate: '2027-02-28' })
  // Nothing under it yet — the board shows the absence by having no pips and no rollup.
  item('init-data-quality', 'Data quality guardrails', 't-initiative', { assignees: ['u-lm'], targetEndDate: '2027-04-30' })

  decompose('init-sso', ['init-identity'])
  decompose('init-trust', ['init-audit'])
  decompose('init-data', ['init-lakehouse'])
  decompose('init-reliability', ['init-observability'])

  card('st-identity-contract', 'Define the identity contract', 't-story', 'b-nova', n.dev, 'inProgress', 34, 12, {
    assignees: ['u-jt', 'u-ds'],
    priority: 'urgent',
    description: '[Enterprise SSO](card:st-enterprise-sso) · [Jonah Tran](user:u-jt)',
    externalLabel: 'Spec',
    externalUrl: 'https://example.com/spec',
    checklist: [
      { id: 'cl-id-1', text: 'Token shape agreed', done: true },
      { id: 'cl-id-2', text: 'Tenant scoping agreed', done: true },
      { id: 'cl-id-3', text: 'Documented for consumers', done: false },
    ],
    targetEndDate: day(9),
  })
  card('st-lakehouse-ingest', 'Lakehouse ingest pipeline', 't-story', 'b-nova', n.dev, 'inProgress', 28, 10, {
    assignees: ['u-ds'],
    priority: 'medium',
    targetStartDate: day(-20),
    targetEndDate: day(-5),
  })
  card('st-error-budget', 'Error budget dashboard', 't-story', 'b-nova', n.dev, 'inProgress', 22, 7, {
    assignees: ['u-rk'],
    targetEndDate: day(21),
  })
  card('st-scim', 'SCIM provisioning spike', 't-spike', 'b-nova', n.test!, 'inProgress', 20, 5, {
    assignees: ['u-jt'],
    checklist: [
      { id: 'cl-scim-1', text: 'Read the spec', done: true },
      { id: 'cl-scim-2', text: 'Try the sandbox', done: false },
      { id: 'cl-scim-3', text: 'Write it up', done: false },
    ],
  })
  card('st-audit-retention', 'Audit log retention', 't-story', 'b-nova', n.test!, 'inProgress', 26, 6, {
    assignees: ['u-lm'],
    priority: 'high',
    targetEndDate: day(16),
  })
  card('st-trial-eligibility', 'Trial eligibility rules', 't-story', 'b-nova', n.ns, 'committed', 18, 8, {
    assignees: ['u-lm'],
    targetEndDate: day(28),
  })
  card('st-cost-attribution', 'Cost attribution per tenant', 't-story', 'b-nova', n.backlog, 'ideas', 11, 11, {
    priority: 'high',
    targetEndDate: day(60),
  })
  card('st-audit-backfill', 'Backfill the audit index', 't-task', 'b-nova', n.backlog, 'ideas', 10, 10, {
  })
  card('st-auth-retire', 'Retire the legacy auth endpoint', 't-story', 'b-nova', n.backlog, 'ideas', 15, 15, {
    assignees: ['u-jt'],
    blocked: true,
    blockedReason: 'Security review pending',
    targetEndDate: day(40),
  })
  card('st-identity-contract-v1', 'Identity contract v1', 't-story', 'b-nova', n.done, 'done', 80, 52, {
    assignees: ['u-jt'],
  })
  card('st-register-export', 'Export the register as CSV', 't-story', 'b-nova', n.done, 'done', 66, 41, {
    assignees: ['u-lm'],
    archived: true,
    archivedAt: ago(40),
  })
  // A cancelled delivery card: Nova's archive shows the unfinished outcome beside completed work.
  card('st-cancel-siem-export', 'SIEM export connector', 't-story', 'b-nova', n.test!, 'inProgress', 24, 9, {
    archived: true,
    archivedAt: ago(6),
    discarded: true,
  })

  // Nova's Discovery flow shows each stage, one discarded option and one ready to deliver.
  card('st-option-region-pinning', 'Regional residency', 't-spike', 'b-nova', n.disc!.explore, 'explore', 14, 4)
  card('st-option-retention-api', 'Retention policy API', 't-story', 'b-nova', n.disc!.ready, 'readyToCommit', 18, 2, {
    assignees: ['u-mb'],
  })
  card('st-option-legacy-portal', 'Legacy portal export', 't-story', 'b-nova', n.disc!.explore, 'explore', 40, 20, {
    archived: true,
    archivedAt: ago(5),
    discarded: true,
  })

  // The Atlas card that waits on the identity platform belongs to the SSO outcome it is for —
  // without this it rolls up to nothing and the story the boundary workflow tells has no shape.
  decompose('init-sso', ['st-enterprise-sso'])
  decompose('init-identity', ['st-identity-contract', 'st-identity-contract-v1', 'st-scim'])
  decompose('init-audit', ['st-audit-backfill', 'st-audit-retention', 'st-auth-retire', 'st-cancel-siem-export'])
  decompose('init-lakehouse', ['st-cost-attribution', 'st-lakehouse-ingest'])
  decompose('init-observability', ['st-error-budget'])
  decompose('init-trial', ['st-trial-eligibility'])

  /* ---------------------------------------------------------------- *
   * Dependencies — links, never a status. The one that matters is the
   * first: Team Atlas cannot finish SSO until Team Nova's identity
   * platform is done, so it shows up in the boundary workflow on Atlas.
   *
   * A link runs across the decomposition, never along it: a card never
   * waits on its own parent or its own descendant, because that is a
   * loop the rollup already describes. So these internal links join two
   * cards below the same initiative, not the initiative and its child.
   * Discovery options carry no dependencies in either direction.
   * ---------------------------------------------------------------- */

  link(1, 'init-identity', 'st-enterprise-sso', { reason: 'SSO is built on the identity platform' })
  link(4, 'st-identity-contract', 'st-enterprise-sso', { reason: 'The SSO buttons consume the contract' })
  link(5, 'st-lakehouse-ingest', 'st-error-budget', { reason: 'Capacity planning reads the lakehouse ingest' })


  /* ---------------------------------------------------------------- *
   * Placements — the work above, in the cells of each board's own flow.
   * ---------------------------------------------------------------- */

  // Company Strategy holds no initiatives of its own: its strategy map reads the outcomes below,
  // which live on the programme boards that own them and are linked to objectives by attribution.

  // Digital line of business — the two commercial outcomes, and the programmes under them.
  place('init-revenue', 'b-lob', lob.init.ip.id)
  place('init-margin', 'b-lob', lob.init.ip.id)
  place('init-selfserve', 'b-lob', lob.init.ip.id)
  place('init-consolidation', 'b-lob', lob.init.ip.id)

  // Product Delivery — the bridge to the teams.
  place('init-checkout', 'b-delivery', del.init.ip.id)
  place('init-data', 'b-delivery', del.init.ip.id)

  // Growth value stream — the trust outcome, and the teams' outcomes it coordinates.
  place('init-trust', 'b-portfolio', p.init.ip.id)
  place('init-journey', 'b-portfolio', p.init.ip.id)
  place('init-reliability', 'b-portfolio', p.init.ip.id)
  place('init-sso', 'b-portfolio', p.init.ip.id)

  // Team Atlas.
  place('init-signup-redesign', 'b-atlas', a.init.ip.id)
  place('init-billing', 'b-atlas', a.init.ip.id)
  place('init-trial', 'b-atlas', a.init.ns.id) // committed, not under way
  place('init-slo', 'b-atlas', a.init.done.id) // delivered: its only card was released

  // Team Nova.
  place('init-identity', 'b-nova', n.init.ip.id)
  place('init-audit', 'b-nova', n.init.ip.id)
  place('init-lakehouse', 'b-nova', n.init.ip.id)
  place('init-observability', 'b-nova', n.init.ip.id)
  place('init-data-quality', 'b-nova', n.init.backlog.id) // nothing below it, and that is all it says

  /**
   * A completed initiative's delivery, kept as history: an archived outcome and its finished
   * leaves. The child cards carry real recorded journeys so Planning can read commitment and
   * delivery from the same moves Flow uses; archived completed initiatives stay in that sample.
   */
  const deliveredInitiative = (
    id: string,
    title: string,
    boardId: string,
    laneId: string,
    completedDaysAgo: number,
    categoryId: string | undefined,
    assignees: string[],
    leafBoardId: string,
    leafLane: Lane,
    leaves: Array<{
      id: string
      title: string
      typeId: string
      createdDaysAgo: number
      doneDaysAgo: number
      assignees?: string[]
    }>,
  ) => {
    const longest = Math.max(...leaves.map((leaf) => leaf.createdDaysAgo - leaf.doneDaysAgo))
    item(id, title, 't-initiative', {
      createdAt: ago(completedDaysAgo + longest + 20),
      assignees,
      ...(categoryId ? { initiativeCategoryId: categoryId } : {}),
      archived: true,
      archivedAt: ago(completedDaysAgo - 1),
    })
    place(id, boardId, laneId, ago(completedDaysAgo))
    for (const leaf of leaves) {
      card(leaf.id, leaf.title, leaf.typeId, leafBoardId, leafLane, 'done', leaf.createdDaysAgo, leaf.doneDaysAgo, {
        assignees: leaf.assignees ?? ['u-rk'],
        archived: true,
        archivedAt: ago(leaf.doneDaysAgo - 1),
      })
    }
    decompose(id, leaves.map((leaf) => leaf.id))
  }

  // Team Atlas delivery history: five delivered outcomes across recent months, with varied
  // delivery times so Planning and Flow read like a real team cadence.
  deliveredInitiative('init-hist-checkout', 'Self-serve checkout', 'b-atlas', a.init.done.id, 8, undefined, ['u-mb'], 'b-atlas', a.done, [
    { id: 'st-hist-checkout-ui', title: 'Checkout summary screen', typeId: 't-story', createdDaysAgo: 74, doneDaysAgo: 8, assignees: ['u-rk'] },
    { id: 'st-hist-checkout-tax', title: 'Tax calculation service', typeId: 't-task', createdDaysAgo: 62, doneDaysAgo: 12, assignees: ['u-ds'] },
  ])
  deliveredInitiative('init-hist-portal', 'Invoice billing portal', 'b-atlas', a.init.done.id, 36, undefined, ['u-ds'], 'b-atlas', a.done, [
    { id: 'st-hist-portal-page', title: 'Billing portal page', typeId: 't-story', createdDaysAgo: 110, doneDaysAgo: 36 },
  ])
  deliveredInitiative('init-hist-metering', 'Usage metering', 'b-atlas', a.init.done.id, 64, undefined, ['u-lm'], 'b-atlas', a.done, [
    { id: 'st-hist-metering-api', title: 'Usage metering API', typeId: 't-story', createdDaysAgo: 150, doneDaysAgo: 64, assignees: ['u-ds'] },
  ])
  deliveredInitiative('init-hist-trial', 'Trial onboarding', 'b-atlas', a.init.done.id, 92, undefined, ['u-lm'], 'b-atlas', a.done, [
    { id: 'st-hist-trial-mail', title: 'Trial welcome emails', typeId: 't-story', createdDaysAgo: 150, doneDaysAgo: 92 },
  ])
  deliveredInitiative('init-hist-alerts', 'Alert routing', 'b-atlas', a.init.done.id, 120, undefined, ['u-rk'], 'b-atlas', a.done, [
    { id: 'st-hist-alerts-routes', title: 'Route alerts to teams', typeId: 't-story', createdDaysAgo: 230, doneDaysAgo: 120 },
  ])

  // Team Nova delivery history: identity, SSO and data outcomes, so both teams show Done work and
  // Planning can compare two real cadences.
  deliveredInitiative('init-hist-export', 'Workspace export', 'b-nova', n.init.done.id, 148, undefined, ['u-ds'], 'b-nova', n.done, [
    { id: 'st-hist-export-file', title: 'Download workspace file', typeId: 't-story', createdDaysAgo: 210, doneDaysAgo: 148 },
  ])
  deliveredInitiative('init-hist-pilot', 'SSO pilot', 'b-nova', n.init.done.id, 176, undefined, ['u-jt'], 'b-nova', n.done, [
    { id: 'st-hist-pilot-tenant', title: 'Pilot tenant sign-in', typeId: 't-story', createdDaysAgo: 300, doneDaysAgo: 176 },
  ])
  deliveredInitiative('init-hist-retention', 'Data retention', 'b-nova', n.init.done.id, 204, undefined, ['u-lm'], 'b-nova', n.done, [
    { id: 'st-hist-retention-policy', title: 'Retention policy controls', typeId: 't-task', createdDaysAgo: 290, doneDaysAgo: 204 },
  ])

  // Growth value stream delivery history: program-level outcomes, their completed work living
  // on Team Nova so Planning reads leaves across boards.
  deliveredInitiative('init-hist-stream-identity', 'Identity onboarding', 'b-portfolio', p.init.done.id, 15, streamCategories.get('Workstream'), ['u-mb'], 'b-nova', n.done, [
    { id: 'st-hist-stream-identity-flow', title: 'Guided identity setup', typeId: 't-story', createdDaysAgo: 95, doneDaysAgo: 15 },
  ])
  deliveredInitiative('init-hist-stream-audit', 'Audit exports', 'b-portfolio', p.init.done.id, 50, streamCategories.get('Enabler'), ['u-lm'], 'b-nova', n.done, [
    { id: 'st-hist-stream-audit-export', title: 'Export audit events', typeId: 't-story', createdDaysAgo: 128, doneDaysAgo: 50 },
  ])
  deliveredInitiative('init-hist-stream-lake', 'Lakehouse foundations', 'b-portfolio', p.init.done.id, 85, streamCategories.get('Workstream'), ['u-ds'], 'b-nova', n.done, [
    { id: 'st-hist-stream-lake-schema', title: 'Lakehouse schema', typeId: 't-task', createdDaysAgo: 201, doneDaysAgo: 85 },
  ])
  deliveredInitiative('init-hist-stream-alerts', 'Proactive alerting', 'b-portfolio', p.init.done.id, 120, streamCategories.get('Enabler'), ['u-rk'], 'b-nova', n.done, [
    { id: 'st-hist-stream-alerts-rules', title: 'Alert rule evaluator', typeId: 't-story', createdDaysAgo: 216, doneDaysAgo: 120 },
  ])

  // Delivered delivery and commercial outcomes, so every programme board has Done history too.
  deliveredInitiative('init-hist-delivery-access', 'Release governance', 'b-delivery', del.init.done.id, 155, undefined, ['u-jt'], 'b-atlas', a.done, [
    { id: 'st-hist-delivery-access-queue', title: 'Release review checklist', typeId: 't-story', createdDaysAgo: 255, doneDaysAgo: 155 },
  ])
  deliveredInitiative('init-hist-lob-contracts', 'Legacy contract migration', 'b-lob', lob.init.done.id, 195, undefined, ['u-lm'], 'b-atlas', a.done, [
    { id: 'st-hist-lob-contracts-run', title: 'Retire legacy contract export', typeId: 't-task', createdDaysAgo: 286, doneDaysAgo: 195 },
  ])


  /* ---------------------------------------------------------------- *
   * What category each initiative is. The categories are the board's, so
   * an initiative is labelled where it is owned.
   * ---------------------------------------------------------------- */

  const categoryOf = (id: string, categoryId: string | undefined) => {
    const item = items.find((i) => i.id === id)
    if (item && categoryId) item.initiativeCategoryId = categoryId
  }
  // Only where the board has categories: a label belongs to the board that owns the outcome, so
  // the line of business and the delivery bridge — which have none — stay plain.
  categoryOf('init-journey', streamCategories.get('Workstream'))
  categoryOf('init-reliability', streamCategories.get('Workstream'))
  categoryOf('init-sso', streamCategories.get('Workstream'))

  /* ---------------------------------------------------------------- *
   * What each piece of work is about. A set, on cards and initiatives
   * alike — and only where the board that owns it defines the tag.
   * ---------------------------------------------------------------- */

  const tagWith = (id: string, ...tagIds: (string | undefined)[]) => {
    const item = items.find((i) => i.id === id)
    const carried = tagIds.filter((t): t is string => Boolean(t))
    if (item && carried.length > 0) item.tagIds = carried
  }
  tagWith('st-enterprise-sso', atlasTags.get('security'), atlasTags.get('customer-facing'))
  tagWith('st-signup-validation', atlasTags.get('customer-facing'))
  tagWith('st-pricing-cache', atlasTags.get('tech-debt'))
  tagWith('st-coupon-retire', atlasTags.get('tech-debt'))
  tagWith('st-auth-retire', novaTags.get('security'))
  tagWith('st-lakehouse-ingest', novaTags.get('data'))
  tagWith('st-audit-retention', novaTags.get('data'))
  tagWith('st-audit-backfill', novaTags.get('data'))
  // An initiative carries them too: a tag is about what the work is, at any altitude.
  tagWith('init-identity', novaTags.get('security'))
  tagWith('init-audit', novaTags.get('security'))

  /* ---------------------------------------------------------------- *
   * Conversation and ownership history: notes with mentions, an
   * assignment, and the partial progress on the Support queue.
   * Addressed to Lena and Jonah so the demo inbox has direct notices
   * without putting a row in Maya's or Riley's inbox unasked.
   * ---------------------------------------------------------------- */

  const addHistory = (id: string, ...entries: ItemLogEntry[]) => {
    const target = items.find((i) => i.id === id)
    if (!target) return
    target.log = [...(target.log ?? []), ...entries].sort((left, right) => left.at - right.at)
  }

  addHistory('st-identity-contract', {
    id: 'st-identity-contract-note-1',
    at: ago(2),
    kind: 'noted',
    by: 'u-ds',
    note: '@Jonah Tran shape agreed',
    mentions: ['u-jt'],
  })
  addHistory('st-trial-eligibility', {
    id: 'st-trial-eligibility-assign-1',
    at: ago(6),
    kind: 'edited',
    by: 'u-rk',
    assigneesAdded: ['u-lm'],
  })
  // The Support queue's Done cell lists two exit criteria; the answered card has the first ticked
  // and the second still open, so the checklist and Summary chip both show (and entering Done from
  // In Progress is not gated by a destination cell's criteria).
  const supportDone = lanes.find((lane) => lane.id === a.support!.done.id)
  if (supportDone) {
    supportDone.exitCriteria = [
      { id: 'criteria-support-repro', text: 'Fix confirmed' },
      { id: 'criteria-support-severity', text: 'Notes linked' },
    ]
    const answered = items.find((i) => i.id === 'st-answer-customer')
    if (answered) {
      answered.criteriaChecks = [{ criterionId: 'criteria-support-repro', at: ago(1), by: 'u-lm' }]
    }
  }

  /* ---------------------------------------------------------------- *
   * Objectives & Key Results — period-committed, never in columns.
   * An objective attaches to a root initiative; everything below it
   * inherits through the decomposition.
   * ---------------------------------------------------------------- */

  const periods: Period[] = [
    { id: 'p-fy26-q4', name: 'FY26 Q4', start: '2026-10-01', end: '2026-12-31' },
  ]
  const objectives: Objective[] = [
    { id: 'obj-activation', title: 'Grow activation', periodId: 'p-fy26-q4' },
    { id: 'obj-efficiency', title: 'Reduce cost to serve', periodId: 'p-fy26-q4' },
    // Deliberately unserved: no initiative carries it, which is one of the two gaps
    // the strategy map exists to show.
    { id: 'obj-reliability', title: 'Improve reliability', periodId: 'p-fy26-q4' },
  ]
  const keyResults = [
    { id: 'kr-completion', objectiveId: 'obj-activation', title: 'Signup completion 85%' },
    { id: 'kr-trial-paid', objectiveId: 'obj-activation', title: 'Trial to paid 12%' },
    { id: 'kr-margin', objectiveId: 'obj-efficiency', title: 'Gross margin 78%' },
    { id: 'kr-cost-tenant', objectiveId: 'obj-efficiency', title: 'Cost per tenant −25%' },
  ]

  // Attribution informs and never counts as WIP. `init-trust` is left unmapped on purpose —
  // the other half of the coverage story.
  edge('attribution', 'obj-activation', 'init-revenue')
  edge('attribution', 'obj-efficiency', 'init-margin')

  // A representative board stream: a creation, an update, a design change and an anonymous
  // deletion. The drawer is not empty on first visit, and the deletion carries no card at all.
  const boardActivity: BoardActivityEvent[] = [
    { id: 'ba-atlas-1', boardId: 'b-atlas', at: T - 3 * 60 * 60 * 1000, actorId: 'u-rk', kind: 'card.created', itemId: 'st-usage-billing' },
    { id: 'ba-atlas-2', boardId: 'b-atlas', at: T - 2 * 60 * 60 * 1000, actorId: 'u-ds', kind: 'card.updated', itemId: 'st-signup-rebuild' },
    { id: 'ba-atlas-3', boardId: 'b-atlas', at: T - 90 * 60 * 1000, actorId: 'u-rk', kind: 'board.updated', summary: 'added the lane Dev to In Progress' },
    { id: 'ba-atlas-4', boardId: 'b-atlas', at: T - 30 * 60 * 1000, actorId: 'u-mb', kind: 'card.deleted' },
  ]

  return {
    users,
    issueTypes,
    boards,
    flows,
    lanes,
    items,
    placements,
    edges,
    links,
    objectives,
    periods,
    keyResults,
    boardTemplates,
    boardCategories,
    boardLabels,
    boardActivity,
  }
}
