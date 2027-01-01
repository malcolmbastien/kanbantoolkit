import { useEffect, useMemo, useRef, useState } from 'react'
import { PANEL_LAYER, PanelClose, usePanelLayer } from './item-panel/parts'
import { usePanelEntrance } from '@/lib/usePanelEntrance'
import { AtSign, Ban, Check, PanelRight, TriangleAlert, UserRound, X } from 'lucide-react'
import { BandBadge } from './BandBadge'
import { DueChip } from './DueChip'
import { TypeIcon } from './TypeIcon'
import { issueTypeIconKey } from '@/domain/typeIcons'
import { myWork, type MyWorkEntry } from '@/domain/mywork'
import { mentionsFor, mentionsOfNotes, mergeMentions, type MentionNote } from '@/domain/mentions'
import { initialsOf, nameOfUser } from '@/domain/users'
import { chipColors } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { useStore } from '@/store'
import { fetchMentions } from '@/lib/history'
import { dismissMentionKey, dismissedMentionKeys, mentionEntryKey } from '@/lib/dismissedMentions'

/**
 * My work — everything the workspace's person is assigned to, assembled from every board,
 * with the board and cell it sits in written on each row. It is a right-side drawer, not a place:
 * the board stays in front, and clicking a card closes this drawer and reads the card in the item
 * panel that takes its place.
 */
export function MyWorkView() {
  const meUserId = useStore((s) => s.meUserId)
  const setUser = useStore((s) => s.setUser)
  const users = useStore((s) => s.users)
  const items = useStore((s) => s.items)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const boards = useStore((s) => s.boards)
  const issueTypes = useStore((s) => s.issueTypes)
  const selectBoard = useStore((s) => s.selectBoard)
  const openItem = useStore((s) => s.openItem)
  const setPanelTab = useStore((s) => s.setPanelTab)
  const focusComment = useStore((s) => s.focusComment)
  const setMyWork = useStore((s) => s.setMyWork)

  // Who is signed in, when the instance says: on an account, this view is *yours* — the picker is
  // the demo's way of saying who you are, and asking a signed-in person to also pick themselves
  // would let them read somebody else's work under the words "my work".
  const account = useAuth((s) => s.user)
  const signedIn = Boolean(account)

  const flows = useStore((s) => s.flows)
  const groups = useMemo(
    () => myWork(items, placements, lanes, boards, flows, meUserId),
    [items, placements, lanes, boards, flows, meUserId],
  )
  // Notes that name this person, across every board. A mention is not assigned work, so it is a
  // reading of its own above the assignment groups rather than another row in them. On an account
  // the notes come from a read — the workspace document carries no history — and what the cards
  // still hold is merged in, so a static deployment is unchanged.
  const [remoteNotes, setRemoteNotes] = useState<MentionNote[]>([])
  useEffect(() => {
    if (!signedIn) {
      setRemoteNotes([])
      return
    }
    let live = true
    void fetchMentions().then((notes) => {
      if (live) setRemoteNotes(notes ?? [])
    })
    return () => {
      live = false
    }
  }, [signedIn])
  const mentions = useMemo(
    () => mergeMentions(mentionsFor(items, placements, meUserId), mentionsOfNotes(remoteNotes, items, placements)),
    [items, placements, meUserId, remoteNotes],
  )
  const me = users.find((u) => u.id === meUserId)
  const total = groups.reduce((n, g) => n + g.entries.length, 0)
  // Dismissals belong to the person and this browser, not the workspace. The state is loaded when
  // the person changes so a picker switch reads that person's own list.
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set())
  useEffect(() => setDismissed(dismissedMentionKeys(meUserId)), [meUserId])
  const visibleMentions = useMemo(
    () => mentions.filter((mention) => !dismissed.has(mentionEntryKey(mention.item.id, mention.entry.id))),
    [mentions, dismissed],
  )

  /**
   * Read the card where it is. Its board becomes the board in front — even when My work was opened
   * over the workspace or another view — and the card opens beside the list. The list is the second
   * sidebar and stays where it was.
   */
  const openDrawer = (itemBoardId: string, itemId: string) => {
    selectBoard(itemBoardId)
    openItem(itemId)
  }

  /** Open the card where its mention lives: the comment in view, or Overview for a description tag. */
  const openMention = (mention: (typeof mentions)[number]) => {
    if (mention.boardId) selectBoard(mention.boardId)
    openItem(mention.item.id)
    if (mention.source === 'description') {
      setPanelTab('overview')
      return
    }
    setPanelTab('comments')
    focusComment(mention.entry.id)
  }

  const dismiss = (mention: (typeof mentions)[number]) => {
    const key = mentionEntryKey(mention.item.id, mention.entry.id)
    dismissMentionKey(meUserId, key)
    setDismissed((current) => new Set(current).add(key))
  }

  /** What makes a row worth a second look: blocked, late, or about to be. A resolved card is done. */
  const attentionOf = (entry: MyWorkEntry): 'risk' | 'watch' | undefined =>
    entry.isResolved
      ? undefined
      : entry.item.blocked || entry.isOverdue
        ? 'risk'
        : entry.isDueSoon
          ? 'watch'
          : undefined

  const panelRef = useRef<HTMLElement>(null)
  const layer = usePanelLayer(panelRef, () => setMyWork(false))
  const entrance = usePanelEntrance()

  return (
    <aside
      ref={panelRef}
      data-my-work
      data-panel="mywork"
      aria-label="My work"
      {...layer}
      className={cn(`${entrance} flex h-full min-h-0 w-[420px] shrink-0 flex-col border-l-2 border-sky-300 bg-slate-50`, PANEL_LAYER, 'handheld:z-[45]')}
    >
      <div data-panel-start tabIndex={-1} className="flex shrink-0 items-center gap-2 outline-none border-b border-sky-200 bg-sky-50/90 px-3 py-2 handheld:py-1.5 handheld:pr-2">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-sky-100 text-sky-700 ring-1 ring-sky-200">
          <UserRound size={13} />
        </span>
        <h2 className="shrink-0 text-body font-semibold text-slate-900">My work</h2>
        <span className="min-w-0 truncate text-meta text-slate-600">
          {total} assigned item{total === 1 ? '' : 's'}
          {total > 0 ? ` on ${groups.length} board${groups.length === 1 ? '' : 's'}` : ''}
        </span>
        <span className="ml-auto" />
        <PanelClose label="Close My work" onClick={() => setMyWork(false)} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {signedIn ? (
            <span className="flex items-center gap-1.5 text-meta text-slate-600" data-my-work-person={meUserId ?? ''}>
              <UserRound size={12} className="text-sky-700" />
              Signed in as <strong className="font-semibold text-slate-800">{me?.name ?? account!.name}</strong>
            </span>
          ) : (
            <label className="flex items-center gap-1.5 text-meta text-slate-600">
              Looking at
              <select
                value={meUserId ?? ''}
                onChange={(e) => setUser(e.target.value || undefined)}
                aria-label="Whose work to show"
                className="rounded-md border border-slate-300 bg-surface px-1.5 py-1 text-meta outline-none focus:ring-2 focus:ring-sky-300 pointer-coarse:min-h-11"
              >
                <option value="">— no one picked —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {visibleMentions.length > 0 && (
          <section data-my-work-mentions className="mb-3 overflow-hidden rounded-lg border border-indigo-200 bg-surface shadow-sm">
            <div className="flex items-center gap-2 border-b border-indigo-100 bg-indigo-50 px-3 py-1.5">
              <AtSign size={13} className="shrink-0 text-indigo-700" />
              <span className="text-meta font-semibold text-indigo-900">Mentions</span>
              <span className="text-micro text-indigo-700">{visibleMentions.length}</span>
            </div>
            <div className="space-y-1 p-1.5">
              {visibleMentions.slice(0, 12).map((mention, index) => {
                const description = mention.source === 'description'
                const author = description ? 'Description' : (nameOfUser(users, mention.entry.by) ?? 'Unknown author')
                return (
                  <div key={`${mention.item.id}-${mention.entry.id}-${index}`} className="group relative">
                    <button
                      data-my-work-mention={mention.item.id}
                      data-my-work-mention-source={description ? 'description' : 'comment'}
                      onClick={() => openMention(mention)}
                      className="flex w-full flex-col gap-0.5 rounded-md px-2 py-1.5 pr-20 text-left transition hover:bg-indigo-50"
                    >
                      <span className="min-w-0 truncate text-meta font-medium text-slate-800">{mention.item.title}</span>
                      <span className="line-clamp-2 text-micro leading-snug text-slate-600">{mention.entry.note}</span>
                      <span className="flex flex-wrap items-center gap-x-1 text-micro text-slate-500">
                        <span data-my-work-mention-author className="font-medium text-slate-600">
                          {author}
                        </span>
                        <span aria-hidden>·</span>
                        <span>{boards.find((b) => b.id === mention.boardId)?.name ?? 'Not on a board'}</span>
                        <span aria-hidden>·</span>
                        <span>{new Date(mention.entry.at).toLocaleDateString([], { day: 'numeric', month: 'short' })}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => dismiss(mention)}
                      aria-label={`Dismiss mention on ${mention.item.title}`}
                      title="Dismiss this mention"
                      className="absolute right-1.5 top-1.5 flex h-8 items-center gap-1 rounded-md px-2 text-micro font-medium text-slate-500 opacity-70 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-rose-300 group-hover:opacity-100 pointer-coarse:h-11 no-hover:opacity-100"
                    >
                      <span>Dismiss</span>
                      <X size={12} />
                    </button>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {signedIn && !me ? (
          <div className="rounded-lg border border-slate-300 bg-surface px-4 py-8 text-center">
            <p className="text-body font-semibold text-slate-800">This workspace has no person for your account.</p>
            <p className="mx-auto mt-1 max-w-md text-meta text-slate-600">
              You are signed in as {account!.name} ({account!.email}), and no one by that name is on this
              workspace — so there is nothing here to assign to you yet. An administrator adds people
              from Admin, and the work assigned to them is what this view shows.
            </p>
          </div>
        ) : !meUserId ? (
          <div className="rounded-lg border border-slate-300 bg-surface px-4 py-8 text-center">
            <p className="text-body font-semibold text-slate-800">Who is here?</p>
            <p className="mx-auto mt-1 max-w-md text-meta text-slate-600">
              My work shows what one person owns. This browser's workspace belongs to {users.length === 1 ? users[0].name : `${users.length} people`} — pick yours.
            </p>
            {users.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => setUser(u.id)}
                    className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-surface px-3 py-1 text-meta font-medium text-slate-700 transition hover:border-sky-300 hover:text-sky-700 pointer-coarse:min-h-11"
                    title={`Show ${u.name}'s work`}
                  >
                    <span className="grid h-4 w-4 place-items-center rounded-full bg-solid-slate-700 text-micro font-bold text-white">{initialsOf(u.name)}</span>
                    I'm {u.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-lg border border-slate-300 bg-surface px-4 py-8 text-center">
            <p className="text-body font-semibold text-slate-800">Nothing assigned to {me?.name ?? 'you'}.</p>
            <p className="mx-auto mt-1 max-w-md text-meta text-slate-600">
              Assign work from a card's panel — assignees are on the item, so this view follows whatever board the work lives on.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map((g) => (
              <section key={g.boardId} data-my-work-board={g.boardId} className="overflow-hidden rounded-lg border border-slate-300 bg-surface shadow-sm">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2">
                  {/* The band is named and drawn as well as coloured: a coloured dot alone left
                      a colour-blind reader to guess which type of board it sat at. */}
                  <BandBadge band={g.band} />
                  <span className="text-body font-semibold text-slate-800">{g.boardName}</span>
                  <span className="text-meta text-slate-600">
                    {g.entries.length} item{g.entries.length === 1 ? '' : 's'}
                  </span>
                  {g.entries.some((e) => attentionOf(e)) && (
                    <span className="ml-auto flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-micro font-semibold text-rose-700 ring-1 ring-rose-200">
                      <TriangleAlert size={11} />
                      {g.entries.filter((e) => attentionOf(e)).length} need attention
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-2">
                  {g.entries.map((e) => {
                    const type = issueTypes.find((t) => t.id === e.item.typeId)
                    const typeChip = chipColors(type?.color ?? '#64748b')
                    const attention = attentionOf(e)
                    return (
                      <div
                        key={e.item.id}
                        data-my-work-item={e.item.id}
                        data-attention={attention ?? (e.isResolved ? 'resolved' : 'none')}
                        className={cn(
                          'group flex items-stretch gap-2 rounded-lg border p-2.5 transition',
                          attention === 'risk'
                            ? 'border-rose-300 bg-rose-50/60'
                            : attention === 'watch'
                              ? 'border-amber-300 bg-amber-50/50'
                              : e.isResolved
                                ? 'border-slate-200 bg-slate-50'
                                : 'border-slate-200 bg-surface hover:border-indigo-300 hover:shadow-sm',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => openDrawer(g.boardId, e.item.id)}
                          title={`Open details for “${e.item.title}”`}
                          className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-1"
                        >
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="inline-flex shrink-0 items-center gap-1 rounded px-1 py-px text-micro font-bold uppercase tracking-wide"
                              style={{ backgroundColor: typeChip.background, color: typeChip.color }}
                            >
                              <TypeIcon icon={type ? issueTypeIconKey(type) : undefined} size={11} reserve />
                              {type?.name ?? 'Item'}
                            </span>
                            {e.item.blocked && (
                              <span className="flex shrink-0 items-center gap-0.5 rounded-md bg-rose-100 px-1.5 py-px text-micro font-bold uppercase tracking-wide text-rose-700">
                                <Ban size={10} /> Blocked
                              </span>
                            )}
                            {/* The date itself, in the board's own words: "3d overdue" says
                                more than "Overdue" and cannot disagree with the filter that
                                narrowed the board. */}
                            <DueChip item={e.item} complete={e.isResolved} />
                            {e.isResolved && (
                              <span className="flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-100 px-1.5 py-px text-micro font-bold uppercase tracking-wide text-emerald-800">
                                <Check size={10} /> Done
                              </span>
                            )}
                          </span>
                          <span className="min-w-0 truncate text-body font-semibold text-slate-800 group-hover:text-indigo-700">
                            {e.item.title}
                          </span>
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-meta text-slate-600">
                            <span className="inline-flex items-center gap-1" title="The cell the work sits in">
                              <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                              {e.cellName}
                            </span>
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <PanelRight size={11} /> Details
                            </span>
                          </span>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}
