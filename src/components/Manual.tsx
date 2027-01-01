import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BookOpen, Keyboard, Search, X } from 'lucide-react'
import {
  MANUAL_GROUPS,
  manualInlineParts,
  manualPage,
  manualPagesMatching,
  type ManualBlock,
} from '@/domain/manual'
import { SHORTCUT_GROUPS, shortcutsIn } from '@/domain/shortcuts'
import { openShortcuts } from '@/lib/shortcutDialog'
import { useDialogFocus } from '@/lib/useDialogFocus'
import { cn } from '@/lib/utils'
import { MANUAL_IMAGES } from './manual/manualImages'

/**
 * The built-in manual: a modal wiki over whatever surface is underneath.
 *
 * The page behind it is dimmed and made modal by the dialog contract: focus is trapped inside,
 * Escape closes it, and a press on the scrim closes it. The index is the left column and the
 * selected page is the right column; inline `[[page|label]]` links move between pages without
 * changing the app's address or leaving the modal.
 */
export function Manual({ onClose, initialPage }: { onClose: () => void; initialPage?: string }) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [pageId, setPageId] = useState(() => manualPage(initialPage).id)
  const page = manualPage(pageId)
  const [query, setQuery] = useState('')

  useDialogFocus(dialogRef, onClose, true, '[data-manual-search]')

  const filteredPages = useMemo(() => manualPagesMatching(query), [query])
  const matching = useMemo(() => new Set(filteredPages.map((entry) => entry.id)), [filteredPages])
  const hasQuery = query.trim().length > 0

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 })
  }, [pageId])

  const goTo = (id: string) => {
    if (id !== pageId) setPageId(id)
  }

  const openShortcutSheet = () => {
    onClose()
    window.setTimeout(openShortcuts, 0)
  }

  return (
    <div
      data-manual-backdrop
      className="fixed inset-0 z-[65] flex items-center justify-center bg-scrim/50 p-4 phone:p-0"
      onMouseDown={onClose}
    >
      <div
        ref={dialogRef}
        data-manual
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-title"
        onMouseDown={(event) => event.stopPropagation()}
        className="flex h-[min(46rem,90vh)] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-slate-300 bg-surface shadow-2xl phone:h-full phone:max-h-none phone:w-full phone:rounded-none phone:border-0"
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-slate-200 bg-surface px-4 py-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
            <BookOpen size={17} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="manual-title" className="text-title font-semibold text-slate-900">
              Manual
            </h2>
            <p className="mt-0.5 truncate text-body text-slate-600">
              A guide to every board, view and control in Kanban Toolkit
            </p>
          </div>
          <button
            type="button"
            data-manual-close
            onClick={onClose}
            aria-label="Close manual"
            title="Close manual"
            className="tap grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={17} aria-hidden />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[16rem_minmax(0,1fr)] phone:grid-cols-1 phone:grid-rows-[auto_minmax(0,1fr)]">
          <nav
            aria-label="Manual contents"
            className="flex min-h-0 flex-col border-r border-slate-200 bg-slate-50 phone:max-h-44 phone:border-b phone:border-r-0"
          >
            <div className="shrink-0 border-b border-slate-200 p-2.5">
              <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100">
                <Search size={13} className="shrink-0 text-slate-400" aria-hidden />
                <span className="sr-only">Find a manual topic</span>
                <input
                  data-manual-search
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Find a topic…"
                  aria-label="Find a manual topic"
                  className="min-w-0 flex-1 bg-transparent text-body text-slate-800 outline-none placeholder:text-slate-400"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear manual search"
                    className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X size={12} aria-hidden />
                  </button>
                )}
              </label>
            </div>
            <div data-manual-index-scroll className="min-h-0 flex-1 overflow-y-auto p-2 scrollbar-none">
              {hasQuery && matching.size === 0 ? (
                <p className="px-1.5 py-2 text-body text-slate-600">No topics match “{query.trim()}”.</p>
              ) : (
                MANUAL_GROUPS.map((group) => {
                  const pages = filteredPages.filter((entry) => entry.group === group.id)
                  if (pages.length === 0) return null
                  return (
                    <section key={group.id} className="mb-3 last:mb-0" aria-labelledby={`manual-group-${group.id}`}>
                      <h3
                        id={`manual-group-${group.id}`}
                        className="px-1.5 pb-1 text-meta font-bold uppercase tracking-wide text-slate-500"
                      >
                        {group.title}
                      </h3>
                      <ul className="space-y-0.5">
                        {pages.map((entry) => {
                          const active = entry.id === pageId
                          return (
                            <li key={entry.id}>
                              <button
                                type="button"
                                data-manual-page={entry.id}
                                aria-current={active ? 'page' : undefined}
                                onClick={() => goTo(entry.id)}
                                className={cn(
                                  'tap flex w-full items-start rounded-md px-1.5 py-1 text-left text-body leading-snug transition',
                                  active
                                    ? 'bg-indigo-50 font-semibold text-indigo-800 ring-1 ring-indigo-200'
                                    : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900',
                                )}
                              >
                                {entry.title}
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  )
                })
              )}
            </div>
          </nav>

          <div ref={contentRef} data-manual-content className="min-h-0 overflow-y-auto bg-surface px-6 py-5 phone:px-4 phone:py-4">
            <article aria-labelledby="manual-page-title" className="mx-auto max-w-3xl">
              <span className="text-body font-bold uppercase tracking-wide text-indigo-600">
                {MANUAL_GROUPS.find((group) => group.id === page.group)?.title ?? 'Manual'}
              </span>
              <h3
                id="manual-page-title"
                data-manual-page-title
                className="mt-1 text-display font-bold leading-tight text-slate-900"
              >
                {page.title}
              </h3>
              <p className="mt-1 text-title text-slate-600">{page.summary}</p>
              <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                {page.blocks.map((block, index) => (
                  <ManualBlockView key={index} block={block} onNavigate={goTo} />
                ))}
              </div>
              {page.id === 'shortcuts' && (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openShortcutSheet}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-body font-semibold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100"
                  >
                    <Keyboard size={14} aria-hidden /> Open the shortcut sheet
                  </button>
                  <span className="text-meta text-slate-500">Or close this manual and press ? outside a field.</span>
                </div>
              )}
            </article>
          </div>
        </div>
      </div>
    </div>
  )
}

function InlineText({ text, onNavigate }: { text: string; onNavigate: (id: string) => void }) {
  return (
    <>
      {manualInlineParts(text).map((part, index) =>
        part.kind === 'link' ? (
          <button
            key={`${part.target}-${index}`}
            type="button"
            data-manual-link={part.target}
            onClick={() => onNavigate(part.target)}
            className="inline rounded-sm font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 transition hover:text-indigo-900 hover:decoration-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            {part.label}
          </button>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  )
}

function ManualBlockView({ block, onNavigate }: { block: ManualBlock; onNavigate: (id: string) => void }) {
  switch (block.type) {
    case 'heading':
      return <h4 className="pt-2 text-title font-semibold text-slate-900">{block.text}</h4>
    case 'paragraph':
      return (
        <p className="text-title leading-relaxed text-slate-700">
          <InlineText text={block.text} onNavigate={onNavigate} />
        </p>
      )
    case 'bullets':
      return (
        <ul className="list-disc space-y-1.5 pl-5 text-title leading-relaxed text-slate-700 marker:text-slate-400">
          {block.items.map((item, index) => (
            <li key={index}>
              <InlineText text={item} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      )
    case 'steps':
      return (
        <ol className="list-decimal space-y-1.5 pl-5 text-title leading-relaxed text-slate-700 marker:font-semibold marker:text-indigo-600">
          {block.items.map((item, index) => (
            <li key={index}>
              <InlineText text={item} onNavigate={onNavigate} />
            </li>
          ))}
        </ol>
      )
    case 'note':
      return (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2.5 text-body leading-relaxed text-indigo-900">
          {block.title && <p className="mb-0.5 text-meta font-bold uppercase tracking-wide text-indigo-700">{block.title}</p>}
          <p>
            <InlineText text={block.text} onNavigate={onNavigate} />
          </p>
        </div>
      )
    case 'image':
      return (
        <figure data-manual-figure className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <img
            src={MANUAL_IMAGES[block.image]}
            alt={block.alt}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
          <figcaption className="border-t border-slate-200 bg-surface px-3 py-2 text-meta leading-relaxed text-slate-600">
            {block.caption}
          </figcaption>
        </figure>
      )
    case 'shortcuts':
      return <ShortcutReference onNavigate={onNavigate} />
  }
}

function ShortcutReference({ onNavigate }: { onNavigate: (id: string) => void }) {
  return (
    <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {SHORTCUT_GROUPS.map((group) => (
        <section key={group} aria-label={group}>
          <h4 className="mb-1 text-meta font-bold uppercase tracking-wide text-slate-500">{group}</h4>
          <dl className="divide-y divide-slate-100">
            {shortcutsIn(group).map((shortcut) => (
              <div key={shortcut.id} className="flex items-start justify-between gap-3 py-1.5">
                <div className="min-w-0">
                  <dt className="text-body text-slate-800">
                    <InlineText text={shortcut.label} onNavigate={onNavigate} />
                  </dt>
                  {shortcut.when && <dd className="text-meta leading-snug text-slate-500">{shortcut.when}</dd>}
                </div>
                <dd className="flex shrink-0 items-center gap-1 pt-0.5" aria-label={shortcut.keys.join(' plus ')}>
                  {shortcut.keys.map((key, index) => (
                    <span key={`${shortcut.id}-${index}`} className="flex items-center gap-1">
                      {index > 0 && <span className="text-meta text-slate-400">+</span>}
                      <Key>{key}</Key>
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-mono text-meta font-semibold text-slate-700 shadow-sm">
      {children}
    </kbd>
  )
}

