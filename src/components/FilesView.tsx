import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Check, Copy, ExternalLink, FolderKanban, Paperclip, RefreshCw, Search } from 'lucide-react'
import { BoardKindBadge } from './HomeBoardViews'
import { WorkspaceShell, WorkspaceTitle } from './WorkspaceShell'
import type { Attachment, Board, Item } from '@/domain/types'
import { attachmentHref, attachmentProblem, fetchWorkspaceAttachments, formatSize } from '@/lib/attachments'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'

interface FileContext {
  file: Attachment
  item?: Item
  board?: Board
}

function fileKind(contentType: string): string {
  const type = contentType.toLowerCase()
  if (type.startsWith('image/')) return 'Image'
  if (type === 'application/pdf') return 'PDF'
  if (type.startsWith('text/')) return 'Text'
  if (type.includes('json') || type.includes('xml') || type.includes('javascript')) return 'Code'
  if (type.includes('zip') || type.includes('compressed') || type.includes('tar')) return 'Archive'
  if (type.startsWith('audio/')) return 'Audio'
  if (type.startsWith('video/')) return 'Video'
  if (type.includes('spreadsheet') || type.includes('excel') || type.includes('csv')) return 'Spreadsheet'
  return 'File'
}

function whenUploaded(at: number): string {
  const date = new Date(at)
  const today = new Date()
  const sameYear = date.getFullYear() === today.getFullYear()
  return date.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

/**
 * Files — every attachment uploaded to a card in the workspace, read-only.
 *
 * The records live on the server and are never stored in the browser's workspace slice. This view
 * reads the workspace list once, joins each file to its card and board from the local graph for
 * context, and offers only reading the file, navigating to the work, and copying its download link.
 * No upload, rename or delete control exists here: file management stays on the card's Files section.
 */
export function FilesView() {
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const placements = useStore((s) => s.placements)
  const selectBoard = useStore((s) => s.selectBoard)
  const openItem = useStore((s) => s.openItem)
  const user = useAuth((s) => s.user)
  const hosted = Boolean(user)
  const [files, setFiles] = useState<Attachment[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [totalFiles, setTotalFiles] = useState(0)
  const [totalSize, setTotalSize] = useState(0)
  const [loading, setLoading] = useState(Boolean(user))
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | undefined>(undefined)
  const [copyError, setCopyError] = useState<string | undefined>(undefined)
  const [q, setQ] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const query = q.trim()

  useEffect(() => {
    let live = true
    setCopiedId(null)
    if (!hosted) {
      setFiles([])
      setNextCursor(null)
      setLoadError(undefined)
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(undefined)
    fetchWorkspaceAttachments({ q: query || undefined })
      .then((page) => {
        if (!live) return
        setFiles(page.data)
        setNextCursor(page.nextCursor)
        setTotalFiles(page.workspaceTotal)
        setTotalSize(page.workspaceTotalSize)
      })
      .catch((problem: unknown) => {
        if (live) setLoadError(attachmentProblem(problem))
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [hosted, reload, query])

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return
    setLoadingMore(true)
    try {
      const page = await fetchWorkspaceAttachments({ cursor: nextCursor, q: query || undefined })
      setFiles((current) => [...current, ...page.data.filter((file) => !current.some((entry) => entry.id === file.id))])
      setNextCursor(page.nextCursor)
    } catch (problem) {
      setLoadError(attachmentProblem(problem))
    } finally {
      setLoadingMore(false)
    }
  }

  const contexts = useMemo<FileContext[]>(() => {
    const itemsById = new Map(items.map((item) => [item.id, item]))
    const boardsById = new Map(boards.map((board) => [board.id, board]))
    const placementsByItem = new Map<string, string[]>()
    for (const placement of placements) {
      const list = placementsByItem.get(placement.itemId)
      if (list) list.push(placement.boardId)
      else placementsByItem.set(placement.itemId, [placement.boardId])
    }
    return files.map((file) => {
      const item = itemsById.get(file.itemId)
      const candidates = (placementsByItem.get(file.itemId) ?? [])
        .map((id) => boardsById.get(id))
        .filter((board): board is Board => Boolean(board))
      const board = candidates.find((entry) => !entry.archived) ?? candidates[0]
      return { file, item, board }
    })
  }, [files, items, boards, placements])

  // The server has already matched a search; the page arrives in its settled order.
  const visible = contexts
  const unavailable = !hosted
    ? 'Files need a server; this workspace keeps its data in this browser.'
    : loadError

  const openCard = ({ item, board }: FileContext) => {
    if (board && boards.some((entry) => entry.id === board.id)) selectBoard(board.id)
    if (item) openItem(item.id)
  }

  const copyLink = async (file: Attachment) => {
    const url = new URL(attachmentHref(file.id), window.location.origin).toString()
    try {
      await navigator.clipboard.writeText(url)
      setCopyError(undefined)
      setCopiedId(file.id)
      window.setTimeout(() => setCopiedId((current) => (current === file.id ? null : current)), 1800)
    } catch {
      setCopyError('The clipboard is not available. Open the file to copy the address from the browser.')
    }
  }

  return (
    <WorkspaceShell active="files">
      <div data-files-view className="mx-auto w-full max-w-[1160px] space-y-4 p-4">
        <header className="flex flex-wrap items-end gap-x-4 gap-y-2">
          <div>
            <WorkspaceTitle kind="files" icon={<Paperclip size={16} />}>
              Files
            </WorkspaceTitle>
            <p className="ml-9 mt-0.5 text-meta text-slate-600">Every file uploaded to a card across the workspace.</p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {hosted && !loadError && (
              <span className="font-mono text-meta tabular-nums text-slate-600" data-files-summary>
                {totalFiles} file{totalFiles === 1 ? '' : 's'}
                {totalFiles > 0 ? ` · ${formatSize(totalSize)}` : ''}
              </span>
            )}
          </div>
        </header>

        {unavailable ? (
          <section className="rounded-xl border border-slate-200 bg-surface p-5 shadow-sm" data-files-unavailable>
            <div className="mx-auto max-w-lg text-center">
              <span className="mx-auto grid h-10 w-10 place-items-center rounded-lg bg-slate-100 text-slate-600">
                <Paperclip size={18} />
              </span>
              <h2 className="mt-3 text-title font-semibold text-slate-800">Files are not available here</h2>
              <p className="mt-1 text-meta text-slate-600">{unavailable}</p>
              {loadError && hosted && (
                <button
                  type="button"
                  onClick={() => setReload((n) => n + 1)}
                  className="tap mt-4 inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-surface px-2.5 py-1.5 text-meta font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                >
                  <RefreshCw size={13} /> Try again
                </button>
              )}
            </div>
          </section>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full max-w-[420px] min-w-[14rem] flex-1">
                <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={q}
                  onChange={(event) => setQ(event.target.value)}
                  placeholder="Search by file, card or board…"
                  aria-label="Search files"
                  className="tap w-full rounded-md border border-slate-200 bg-surface py-1.5 pl-8 pr-2 text-meta outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              <span className="ml-auto text-micro font-medium text-slate-600">Newest first</span>
            </div>

            {copyError && (
              <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-meta text-amber-900">
                {copyError}
              </p>
            )}

            {loading ? (
              <section className="rounded-xl border border-slate-200 bg-surface p-5 text-meta text-slate-600 shadow-sm">
                Reading the workspace&apos;s files…
              </section>
            ) : query && visible.length === 0 ? (
              <section className="rounded-xl border border-slate-200 bg-surface px-5 py-10 text-center shadow-sm" data-files-empty-search>
                <h2 className="text-title font-semibold text-slate-800">No files found</h2>
                <p className="mx-auto mt-1 max-w-md text-meta text-slate-600">
                  Nothing matches “{query}”. Try the file name, its card title or its board.
                </p>
                <button
                  type="button"
                  onClick={() => setQ('')}
                  className="tap mt-3 rounded-md border border-slate-300 bg-surface px-2.5 py-1.5 text-meta font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                >
                  Clear search
                </button>
              </section>
            ) : files.length === 0 ? (
              <section className="rounded-xl border border-slate-200 bg-surface px-5 py-10 text-center shadow-sm" data-files-empty>
                <span className="mx-auto grid h-10 w-10 place-items-center rounded-lg bg-slate-100 text-slate-600">
                  <Paperclip size={18} />
                </span>
                <h2 className="mt-3 text-title font-semibold text-slate-800">No files yet</h2>
                <p className="mx-auto mt-1 max-w-md text-meta text-slate-600">
                  Files uploaded to a card&apos;s Files section will appear here for everyone in the workspace.
                </p>
              </section>
            ) : (
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-sm">
                <ul className="divide-y divide-slate-100">
                  {visible.map((context) => {
                    const { file, item, board } = context
                    const copied = copiedId === file.id
                    return (
                      <li
                        key={file.id}
                        data-file-row={file.id}
                        className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 transition hover:bg-slate-50"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600" aria-hidden>
                          <Paperclip size={16} />
                        </span>
                        <span className="min-w-0 flex-1 basis-56">
                          <a
                            href={attachmentHref(file.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-file-open={file.id}
                            className="flex max-w-full items-center gap-1.5 truncate text-left text-meta font-semibold text-slate-800 hover:text-indigo-700 hover:underline"
                            title={`Open ${file.fileName}`}
                          >
                            <span className="truncate">{file.fileName}</span>
                            <ExternalLink size={11} className="shrink-0 text-slate-400" aria-hidden />
                          </a>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-micro text-slate-500">
                            <span>{fileKind(file.contentType)}</span>
                            <span aria-hidden>·</span>
                            <span className="tabular-nums">{formatSize(file.size)}</span>
                            <span aria-hidden>·</span>
                            <span>Uploaded {whenUploaded(file.createdAt)}</span>
                          </span>
                        </span>
                        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                          {board && (
                            <span className="inline-flex items-center gap-1">
                              <BoardKindBadge band={board.band} />
                              <button
                                type="button"
                                data-file-board={board.id}
                                onClick={() => selectBoard(board.id)}
                                title={`Open board ${board.name}`}
                                className="tap inline-flex max-w-[12rem] items-center gap-1 truncate rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                              >
                                <FolderKanban size={12} className="shrink-0" />
                                <span className="truncate">{board.name}</span>
                              </button>
                            </span>
                          )}
                          {item ? (
                            <button
                              type="button"
                              data-file-card={item.id}
                              onClick={() => openCard(context)}
                              title={`Open card ${item.title}`}
                              className="tap inline-flex max-w-[18rem] items-center gap-1 truncate rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-meta font-medium text-indigo-800 hover:border-indigo-300 hover:bg-indigo-100"
                            >
                              <span className="truncate">{item.title}</span>
                              <ArrowUpRight size={12} className="shrink-0" />
                            </button>
                          ) : (
                            <span className="text-micro italic text-slate-500">Card no longer exists</span>
                          )}
                        </span>
                        <button
                          type="button"
                          data-file-copy={file.id}
                          onClick={() => void copyLink(file)}
                          className={cn(
                            'tap inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-meta font-medium transition',
                            copied
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : 'border-slate-300 bg-surface text-slate-600 hover:border-indigo-300 hover:text-indigo-700',
                          )}
                          title="Copy link to file"
                        >
                          {copied ? <Check size={12} /> : <Copy size={12} />}
                          {copied ? 'Copied' : 'Copy link'}
                        </button>
                      </li>
                    )
                  })}
                </ul>
                {(nextCursor || query || visible.length > 0) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3 py-2">
                    <p className="text-micro text-slate-600" data-files-filter-count>
                      Showing {visible.length} of {totalFiles} files.
                    </p>
                    {nextCursor && (
                      <button
                        type="button"
                        onClick={() => void loadMore()}
                        disabled={loadingMore}
                        className="tap rounded-md border border-slate-300 bg-surface px-3 py-1.5 text-meta font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50"
                      >
                        {loadingMore ? 'Loading…' : 'Load more files'}
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </WorkspaceShell>
  )
}
