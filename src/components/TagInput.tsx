import { useEffect, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { chipColors } from '@/lib/colors'
import type { Tag } from '@/domain/types'
import { VocabularyMark } from './TypeIcon'

/**
 * Add a tag by typing.
 *
 * The select it replaced made you read a list to find a word you already knew. Here the field
 * offers the board's own vocabulary as you type — swatch and all — and Enter takes the
 * highlighted one, so a tag is a word rather than a hunt.
 *
 * A word the board does not define yet is offered as a new tag rather than refused: the person
 * typing it is mid-thought, and sending them to board settings to define a word they have just
 * written is the sort of detour that stops people labelling anything. The board's settings stay
 * where tags are managed — renamed, recoloured, removed — and the created tag arrives there.
 */
export function TagInput({
  tags,
  carried,
  onAdd,
  onCreate,
  className,
  bare = false,
}: {
  /** The tags the board offers, in the order it lists them. */
  tags: Tag[]
  /** Ids this item already carries — offered as "on", never added twice. */
  carried: string[]
  onAdd: (tagId: string) => void
  /** A name the board does not define yet, to be defined and applied in one gesture. */
  onCreate: (name: string) => void
  className?: string
  /**
   * Draw the input without its border or ground because it sits inside a well that already has
   * them: the tags and the way to add another are one field, not a field beside a field.
   */
  bare?: boolean
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)
  const [active, setActive] = useState(0)
  const boxRef = useRef<HTMLDivElement>(null)
  const listId = 'kanbantoolkit-tag-options'

  const on = new Set(carried)
  const term = query.trim()
  const needle = term.toLowerCase()
  // Prefixes first: typing "de" should reach "Debt" before "Tech-debt", the way a person expects.
  const available = tags.filter((t) => !on.has(t.id))
  const matches = !needle
    ? available
    : available
        .filter((t) => t.name.toLowerCase().includes(needle))
        .sort((a, b) => Number(!a.name.toLowerCase().startsWith(needle)) - Number(!b.name.toLowerCase().startsWith(needle)))

  // A name the board already defines — carried here or not — is that tag, never a second one
  // differing only in case. So the only thing to create is a word it has never heard.
  const create = term && !tags.some((t) => t.name.toLowerCase() === needle) ? term : null
  const options: ({ kind: 'tag'; tag: Tag } | { kind: 'create'; name: string })[] = [
    ...matches.map((tag) => ({ kind: 'tag' as const, tag })),
    ...(create ? [{ kind: 'create' as const, name: create }] : []),
  ]

  const openList = () => {
    const rect = boxRef.current?.getBoundingClientRect()
    if (rect) {
      const below = window.innerHeight - rect.bottom
      setOpenUp(below < 240 && rect.top > below)
    }
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  // The highlight never points past a list that just got shorter.
  useEffect(() => setActive(0), [needle])

  const choose = (option: (typeof options)[number]) => {
    if (option.kind === 'tag') onAdd(option.tag.id)
    else onCreate(option.name)
    setQuery('')
    openList()
  }

  // Why the list is empty. Never a blank, and never a lie: a word the board defines but the item
  // already wears is not a miss, and a word nobody has used yet is a tag waiting to be made.
  const empty =
    tags.length === 0
      ? 'This board has no tags yet.'
      : !term && available.length === 0
        ? 'Every tag this board defines is already on this item.'
        : 'Already on this item.'

  return (
    <div ref={boxRef} className={cn('relative', className)}>
      <input
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && options[active] ? `kanbantoolkit-tag-option-${active}` : undefined}
        aria-label="Add a tag"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          openList()
        }}
        onFocus={openList}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            openList()
            if (options.length === 0) return
            setActive((i) => (e.key === 'ArrowDown' ? (i + 1) % options.length : (i - 1 + options.length) % options.length))
            return
          }
          if (e.key === 'Enter') {
            e.preventDefault()
            if (open && options[active]) choose(options[active])
            return
          }
          if (e.key === 'Escape') {
            // The list is the topmost layer, so Escape closes it rather than the drawer behind
            // it — a popover is dismissed first, the way the card menu's flyout is. Only the
            // open list swallows the key; a second Escape closes the panel, as it should.
            setQuery('')
            if (!open) return
            e.preventDefault()
            e.stopPropagation()
            setOpen(false)
          }
        }}
        placeholder={tags.length === 0 ? 'Add or create a tag…' : 'Add a tag…'}
        title="Type to find a tag, or make a new one"
        autoComplete="off"
        spellCheck={false}
        className={cn(
          'w-full min-w-[7rem] text-meta outline-none',
          bare
            ? 'bg-transparent px-0.5 py-0.5 focus:ring-0 pointer-coarse:min-h-11'
            : 'rounded-md border border-slate-200 bg-surface px-1.5 py-1 focus:ring-2 focus:ring-indigo-300',
        )}
      />
      {open && (
        <div
          id={listId}
          role="listbox"
          className={cn(
            'absolute left-0 z-30 max-h-56 w-56 overflow-y-auto rounded-lg border border-slate-200 bg-surface py-0.5 shadow-lg',
            openUp ? 'bottom-full mb-1' : 'top-full mt-1',
          )}
        >
          {options.length === 0 ? (
            <p className="px-2.5 py-1.5 text-meta text-slate-600">{empty}</p>
          ) : (
            options.map((option, i) => (
              <button
                key={option.kind === 'tag' ? option.tag.id : 'create'}
                id={`kanbantoolkit-tag-option-${i}`}
                role="option"
                aria-selected={i === active}
                // Keep the caret in the field: a pick and you carry on typing the next one.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(option)}
                onMouseEnter={() => setActive(i)}
                title={
                  option.kind === 'create'
                    ? `Create “${option.name}” on this board`
                    : undefined
                }
                className={cn(
                  'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition',
                  i === active ? 'bg-slate-50 font-semibold text-slate-800' : 'text-slate-700',
                )}
              >
                {option.kind === 'tag' ? (
                  <>
                    <VocabularyMark
                      icon={option.tag.icon}
                      color={option.tag.color}
                      size={12}
                      dotColor={chipColors(option.tag.color).background}
                      swatch="tag"
                    />
                    <span className="min-w-0 flex-1 truncate">{option.tag.name}</span>
                  </>
                ) : (
                  <>
                    <Plus size={12} className="shrink-0 text-indigo-500" />
                    <span className="min-w-0 flex-1 truncate">
                      Create <span className="font-semibold">“{option.name}”</span>
                    </span>
                  </>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
