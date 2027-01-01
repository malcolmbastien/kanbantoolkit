/**
 * Ready-made ritual prompts, served by MCP (`prompts/list`, `prompts/get`).
 *
 * A prompt is instructions for the agent, never a write. Each one points at a ritual reading tool
 * so the agent receives the domain's numbers instead of recomputing WIP, queue age or rollups,
 * then describes the read/write loop the ritual may follow when the credential has write scopes.
 */

import { grants, type Scope } from '../../src/domain/scopes'

export interface PromptArgument {
  name: string
  description: string
  required?: boolean
}

export interface PromptSpec {
  name: string
  title: string
  description: string
  /** The credential must carry this scope to see and call the prompt. */
  scope: Scope
  arguments: PromptArgument[]
  build(args: Record<string, string | undefined>): string
}

const optional = (name: string, description: string): PromptArgument => ({ name, description, required: false })

export const PROMPTS: PromptSpec[] = [
  {
    name: 'wip-standup',
    title: 'Ageing WIP standup',
    description:
      'Prepare a daily standup from ageing work in progress: read wip_standup, lead with WIP limits, blocked and old cards, then optionally move, block, assign or note cards with the normal write tools.',
    scope: 'items:read',
    arguments: [optional('boardId', 'One team board id to narrow the standup; omit for every team board.')],
    build: (args) => `You are preparing a Lean daily standup on Kanban Toolkit.

1. Call \`wip_standup\`${args.boardId ? ` with \`boardId: "${args.boardId}"\`` : ' with no arguments to read every active team board'}.
   Use the numbers it returns — do not recompute days in stage, WIP limits or dependencies yourself.
2. Report, in this order:
   - the headline totals: cards in flight, over-limit columns, blocked, waiting, unowned and oldest age;
   - every over-limit or at-limit column first, naming the board, flow, column, count and limit;
   - cards oldest first, each with title, board, column, days in stage, assignees, and any blocked reason or waiting-on item;
   - one short list of the three most useful standup questions, grounded in those cards.
3. If the reader asks you to act, or confirms a proposed action, use the normal tools:
   - \`get_board\` for lane ids, then \`move_item\` to pull a card; report any WIP, exit-criteria or section refusal verbatim instead of trying to bypass it;
   - \`get_item\` for the revision, then \`block_item\` with a reason, \`unblock_item\`, or \`update_item\` to set an owner or priority;
   - \`add_note\` to leave a short standup note on a card.
   Never change work nobody asked you to change, and never invent a card, owner or reason.`,
  },
  {
    name: 'queue-bottlenecks',
    title: 'Queue bottlenecks across stacked boards',
    description:
      'Review queues and blocked work across team boards and their stacked programs: read queue_bottlenecks, rank the queues by count and age, then optionally pull, block or note cards with the normal write tools.',
    scope: 'items:read',
    arguments: [optional('boardId', 'One team board id to narrow the review; omit for every team board and program stack.')],
    build: (args) => `You are reviewing queue bottlenecks for a Lean operations or delivery review.

1. Call \`queue_bottlenecks\`${args.boardId ? ` with \`boardId: "${args.boardId}"\`` : ' with no arguments to read every active team board and the active program stacks'}.
   Use its queue counts, ages, WIP limits and waiting counts; do not recompute them.
2. Report, in this order:
   - totals: queued cards, over-limit queues, blocked, waiting, unowned and oldest age;
   - the largest and oldest queues, naming board, flow, queue, count, oldest and average age, and whether a limit is at or over;
   - any stacked program where linked boards carry queue load, comparing the linked boards named in \`stacks\`;
   - the smallest set of next actions (pull, unblock, assign) that would reduce the bottleneck.
3. If asked to act, read \`get_board\` for the destination cell and \`get_item\` for the revision, then
   \`move_item\`, \`block_item\`, \`unblock_item\`, \`update_item\` or \`add_note\`. A WIP policy or open exit
   criterion may refuse a move: report the refusal in its own words. Never change work unasked or invent missing data.`,
  },
  {
    name: 'weekly-okr-rollup',
    title: 'Weekly OKR roll-up',
    description:
      'Write a weekly OKR roll-up from objective completeness, health, mapped initiatives and coverage gaps: read okr_summary, report per period, and optionally map or unmap initiatives when asked.',
    scope: 'boards:read',
    arguments: [optional('periodId', 'One period id to narrow the roll-up; omit for every period with objectives.')],
    build: (args) => `You are writing a weekly OKR roll-up for management.

1. Call \`okr_summary\`${args.periodId ? ` with \`periodId: "${args.periodId}"\`` : ' with no arguments to read every period'}.
   Its completeness, health flags, mapped initiatives and gaps are the domain's readings — do not
   recalculate percentages, invent target numbers or grade an objective.
2. Report, per period:
   - the period counts (objectives, unserved, at risk, watch, on track);
   - for each objective: title, completeness (or "No coverage"), health and warning reasons, key results
     as the statements they are, and the mapped initiatives with their stage and state;
   - the gaps: objectives no initiative serves and top-level initiatives serving no objective.
3. If asked to act, confirm the specific mapping first, then use \`list_objectives\`/\`list_items\` to
   check ids and \`map_initiative\` or \`unmap_initiative\` (only a top-level initiative can map; one
   objective per initiative). Use \`add_note\` to record a decision. Never change an objective to make a
   number look better, and never add a typed score or percentage.`,
  },
]

export function promptsFor(scopes: readonly Scope[]): PromptSpec[] {
  return PROMPTS.filter((prompt) => grants(scopes, prompt.scope))
}

export const promptView = (prompt: PromptSpec) => ({
  name: prompt.name,
  title: prompt.title,
  description: prompt.description,
  arguments: prompt.arguments,
})
