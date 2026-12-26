import { UserRound } from 'lucide-react'
import type { BoardModel } from '@/domain/boardModel'
import type { Graph } from '@/domain/derive'
import { initiativeInvolvement } from '@/domain/initiativeInvolvement'
import { STAGE_LABELS } from '@/domain/lanes'
import { peopleOf } from '@/domain/users'
import type { Item, User } from '@/domain/types'
import { BUCKET_DOT } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { PersonAvatar } from '../PersonAvatar'
import { Section } from '../ItemHierarchySections'

/**
 * The initiative's Relationships reading of who is behind the work below.
 *
 * It is a plain aggregate list, not a map: one row per person, direct assignees first, then the
 * people reached through the work below. A person carries the work they are assigned to beneath
 * their name, and leaf work with nobody on it is gathered under Unassigned. Nothing here edits an
 * assignment; the list is re-derived from the same graph every other hierarchy reading uses.
 */
export function InitiativeInvolvement({
  itemId,
  graph,
  users,
  model,
  headingLevel = 'h3',
  onSelectPerson,
  selectablePersonIds,
}: {
  itemId: string
  graph: Graph
  users: User[]
  model: BoardModel
  headingLevel?: 'h3' | 'h4'
  /** When present, a map person's name becomes a button that selects them (the Work map). */
  onSelectPerson?: (personId: string) => void
  selectablePersonIds?: ReadonlySet<string>
}) {
  const reading = initiativeInvolvement(itemId, graph)
  const empty = reading.people.length === 0 && reading.unassigned.length === 0
  const workLine = (work: Item) => {
    const bucket = model.rollup.get(work.id)?.bucket ?? 'backlog'
    return (
      <li key={work.id} data-involved-work={work.id} className="flex min-w-0 items-center gap-1.5 text-micro text-slate-700">
        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', BUCKET_DOT[bucket])} aria-hidden />
        <span className="sr-only">{STAGE_LABELS[bucket]}: </span>
        <span className="min-w-0 truncate" title={work.title}>
          {work.title}
        </span>
      </li>
    )
  }

  return (
    <div data-initiative-involved-section={itemId}>
    <Section label="Everyone involved" count={reading.people.length} headingLevel={headingLevel}>
      {empty ? (
        <p data-involved-empty className="text-meta text-slate-600">
          Nobody is assigned to this initiative or to the work below it yet.
        </p>
      ) : (
        <div
          data-initiative-involved
          className="overflow-hidden rounded-xl bg-surface shadow-sm ring-1 ring-slate-200"
        >
          <ul className="divide-y divide-slate-100">
            {reading.people.map((person) => {
              const [user] = peopleOf(users, [person.personId])
              const selectable =
                Boolean(onSelectPerson) && (!selectablePersonIds || selectablePersonIds.has(person.personId))
              return (
                <li
                  key={person.personId}
                  data-involved-person={person.personId}
                  className="flex items-start gap-2.5 px-3 py-2.5"
                >
                  <PersonAvatar user={user} gone={user.gone} className="mt-px" />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-h-6 items-center">
                      {selectable ? (
                        <button
                          type="button"
                          data-inspector-person={person.personId}
                          onClick={() => onSelectPerson?.(person.personId)}
                          title={`Select ${user.name} on the work map`}
                          className="tap flex min-w-0 items-center rounded-md text-left text-meta font-semibold text-slate-800 transition hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                        >
                          <span className="min-w-0 truncate">{user.name}</span>
                        </button>
                      ) : (
                        <span className="min-w-0 truncate text-meta font-semibold text-slate-800">{user.name}</span>
                      )}
                    </div>
                    {person.items.length > 0 && (
                      <ul data-involved-work-list className="mt-0.5 space-y-0.5">
                        {person.items.map(workLine)}
                      </ul>
                    )}
                  </div>
                </li>
              )
            })}
            {reading.unassigned.length > 0 && (
              <li data-involved-unassigned className="flex items-start gap-2.5 px-3 py-2.5">
                <span
                  className="mt-px grid h-6 w-6 shrink-0 place-items-center rounded-full border border-dashed border-slate-300 text-slate-500"
                  aria-hidden
                >
                  <UserRound size={13} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex min-h-6 items-center">
                    <span className="text-meta font-semibold text-slate-600">Unassigned</span>
                  </div>
                  <ul data-involved-work-list className="mt-0.5 space-y-0.5">
                    {reading.unassigned.map(workLine)}
                  </ul>
                </div>
              </li>
            )}
          </ul>
        </div>
      )}
    </Section>
    </div>
  )
}
