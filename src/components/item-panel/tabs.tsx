/**
 * The drawer's conversation and its history, as sections of their own.
 *
 * Both are lists: comments are the notes a person reads, history is everything else the card
 * records. They take what they draw and nothing else, which is what lets them live outside the
 * panel's 2,700-line render path (task 270).
 */

import type { ReactNode, RefObject } from 'react'
import { FORMER_MEMBER } from '@/domain/users'
import { renderCommentMarkdown } from '@/lib/mentionMarkup'
import type { LogPage } from '@/lib/history'
import type { ReferenceResolvers } from '@/domain/references'
import type { ItemLogEntry, User } from '@/domain/types'
import { cn } from '@/lib/utils'
import { PersonAvatar } from '../PersonAvatar'
import { AgentVia } from '../AgentVia'
import { Section } from '../ItemHierarchySections'
import { whenLabel } from './parts'

export function CommentsTab({
  comments,
  historyLoading,
  commentFocusId,
  userById,
  users,
  authorOf,
  commentsEnd,
  historyPage,
  loadEarlier,
  historyBusy,
  resolveReferences,
  onOpenCard,
}: {
  comments: ItemLogEntry[]
  historyLoading: boolean
  commentFocusId: string | null
  userById: (id: string) => User | undefined
  users: User[]
  authorOf: (entry: ItemLogEntry) => string | undefined
  commentsEnd: RefObject<HTMLDivElement | null>
  historyPage?: LogPage | null
  loadEarlier: () => void
  historyBusy: boolean
  /** Current workspace labels for reference links written into a comment. */
  resolveReferences?: ReferenceResolvers
  /** Open a card referenced with `#` in a comment. */
  onOpenCard?: (itemId: string) => void
}) {
  return (
    <Section label="Comments" count={comments.length} aside={<span className="text-micro text-slate-600">Oldest first</span>}>
      {comments.length === 0 ? (
        historyLoading ? (
          <p className="text-meta text-slate-600" data-comments-loading>
            Loading comments…
          </p>
        ) : (
          <p className="text-meta text-slate-600">No comments yet.</p>
        )
      ) : (
        <div className="space-y-2">
          {comments.map((entry) => {
            const author = entry.by ? userById(entry.by) : undefined
            return (
              <article
                key={entry.id}
                data-comment-entry={entry.id}
                data-comment-focus={commentFocusId === entry.id ? '' : undefined}
                className={cn(
                  'rounded-lg border border-slate-200 bg-surface px-2.5 py-2',
                  commentFocusId === entry.id && 'border-indigo-300 bg-indigo-50/60 ring-2 ring-indigo-200',
                )}
              >
                <div className="flex items-center gap-1.5 text-micro text-slate-600">
                  {entry.by ? (
                    <>
                      <PersonAvatar user={author ?? { name: authorOf(entry) ?? FORMER_MEMBER }} gone={!author} small />
                      <span className="font-semibold text-slate-700">{authorOf(entry) ?? FORMER_MEMBER}</span>
                      <span aria-hidden>·</span>
                    </>
                  ) : null}
                  <span>{whenLabel(entry.at)}</span>
                  {entry.via ? <AgentVia name={entry.via} /> : null}
                </div>
                <div
                  className="mt-1 text-meta leading-relaxed text-slate-700"
                  onClick={(event) => {
                    if (!onOpenCard) return
                    const ref = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-card-ref]')
                    const id = ref?.getAttribute('data-card-ref')
                    if (!id) return
                    event.preventDefault()
                    event.stopPropagation()
                    onOpenCard(id)
                  }}
                  dangerouslySetInnerHTML={{
                    __html: renderCommentMarkdown(entry.note ?? '', entry.mentions ?? [], users, resolveReferences),
                  }}
                />
              </article>
            )
          })}
          <div ref={commentsEnd} />
          {historyPage?.nextCursor && (
            <button
              type="button"
              data-history-more
              onClick={() => void loadEarlier()}
              disabled={historyBusy}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-meta text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
            >
              {historyBusy ? 'Loading…' : 'Load earlier comments'}
            </button>
          )}
        </div>
      )}
    </Section>
  )
}

export function HistoryTab({
  isInitiative,
  initiativeFlow,
  flowDetail,
  historyEntries,
  historyLoading,
  historyPage,
  historyBusy,
  loadEarlier,
  historyTotal,
  logLength,
  userById,
  authorOf,
  logStyles,
}: {
  isInitiative: boolean
  initiativeFlow: ReactNode
  flowDetail: ReactNode
  historyEntries: ItemLogEntry[]
  historyLoading: boolean
  historyPage?: LogPage | null
  historyBusy: boolean
  loadEarlier: () => void
  historyTotal: number
  logLength: number
  userById: (id: string) => User | undefined
  authorOf: (entry: ItemLogEntry) => string | undefined
  logStyles: Record<string, string>
}) {
  return (
    <>
      {isInitiative ? initiativeFlow : flowDetail}
      <Section label="History" count={historyEntries.length} aside={<span className="text-micro text-slate-600">Newest first</span>}>
        {historyLoading ? (
          <p className="text-meta text-slate-600" data-history-loading>
            Loading history…
          </p>
        ) : historyEntries.length === 0 ? (
          <p className="text-meta text-slate-600">No changes yet.</p>
        ) : (
          <div className="space-y-1">
            {[...historyEntries].reverse().map((entry) => {
              // Landing in Done is the entry the whole history was heading for: it wears the
              // accent, so a delivered card's story ends visibly instead of in the same grey.
              const doneMove = entry.kind === 'moved' && entry.toStage === 'done'
              const author = entry.by ? userById(entry.by) : undefined
              return (
                <div
                  key={entry.id}
                  data-done-move={doneMove ? '' : undefined}
                  className={cn(
                    'flex items-start gap-2 rounded-lg border px-2.5 py-2',
                    doneMove ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200',
                  )}
                >
                  <span
                    className={cn(
                      'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                      doneMove ? 'bg-solid-emerald-500' : (logStyles[entry.kind] ?? 'bg-slate-300'),
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-meta text-slate-700">
                      <span className="font-medium capitalize">{entry.kind}</span>
                      {entry.note ? ` — ${entry.note}` : ''}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-micro text-slate-600">
                      <span>{whenLabel(entry.at)}</span>
                      {entry.by ? (
                        <>
                          <span aria-hidden>·</span>
                          <PersonAvatar
                            user={author ?? { name: authorOf(entry) ?? FORMER_MEMBER }}
                            gone={!author}
                            small
                          />
                          <span className="font-medium text-slate-700">{authorOf(entry) ?? FORMER_MEMBER}</span>
                        </>
                      ) : null}
                      {entry.via ? (
                        <>
                          <span aria-hidden>·</span>
                          <AgentVia name={entry.via} />
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              )
            })}
            {historyPage?.nextCursor && (
              <button
                type="button"
                data-history-more
                onClick={() => void loadEarlier()}
                disabled={historyBusy}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-meta text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
              >
                {historyBusy ? 'Loading…' : `Load earlier history (${Math.max(0, historyTotal - logLength)} more)`}
              </button>
            )}
          </div>
        )}
      </Section>
    </>
  )
}
