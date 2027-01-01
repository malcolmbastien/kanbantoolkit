import { useEffect, useMemo, useRef, useState } from 'react'
import { Node, mergeAttributes } from '@tiptap/core'
import {
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  useEditorState,
  type ReactNodeViewProps,
} from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { AtSign, Bold, Check, Code, Hash, Heading2, Italic, Link2, List, ListOrdered, StickyNote, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { renderMarkdown } from '@/lib/markdown'
import { STAGE_PILL } from '@/lib/colors'
import { STAGE_LABELS } from '@/domain/lanes'
import { statusStageOf } from '@/domain/derive'
import { htmlToMarkdown, safeMarkdownUrl } from '@/lib/richText'
import {
  cardReferenceMatches,
  referenceQueryAt,
  type ReferenceKind,
  type ReferenceResolvers,
} from '@/domain/references'
import { initialsOf } from '@/domain/users'
import {
  CARD_REFERENCE_PILL,
  MISSING_REFERENCE_PILL,
  USER_MENTION_PILL,
} from '@/lib/referenceMarkup'
import { useStore } from '@/store'

const attributeText = (value: unknown): string => (typeof value === 'string' ? value : '')

/**
 * A card chip in the editor: the card mark, the target's current title and a badge for its
 * current derived status. The title and status follow the workspace live, falling back to the
 * stored label when the target is gone.
 */
function CardRefView({ node }: ReactNodeViewProps) {
  const id = attributeText(node.attrs.id)
  const fallback = attributeText(node.attrs.label)
  const item = useStore((s) => s.items.find((candidate) => candidate.id === id))
  const stage = useStore((s) =>
    statusStageOf(id, {
      items: s.items,
      edges: s.edges,
      links: s.links,
      placements: s.placements,
      lanes: s.lanes,
    }),
  )
  const missing = !item
  const title = item?.title ?? fallback
  const status = stage ? STAGE_LABELS[stage] : undefined
  return (
    <NodeViewWrapper
      as="span"
      data-card-ref={id}
      data-card-ref-view
      data-card-missing={missing ? '' : undefined}
      contentEditable={false}
      title={
        missing
          ? `Referenced card unavailable: ${fallback || 'unknown'}`
          : `Open ${title}${status ? ` · ${status}` : ''}`
      }
      className={cn(
        CARD_REFERENCE_PILL,
        'cursor-pointer',
        missing && MISSING_REFERENCE_PILL,
        item?.archived && 'opacity-75',
      )}
    >
      <StickyNote data-card-ref-icon size={11} className="shrink-0 text-slate-500" aria-hidden />
      <span data-card-ref-title className="min-w-0 break-words">
        {title || 'Card'}
      </span>
      {stage && (
        <span
          data-card-ref-status={stage}
          title={`Current status: ${STAGE_LABELS[stage]}`}
          className={cn(
            'shrink-0 whitespace-nowrap rounded px-1 py-px text-micro font-semibold leading-none',
            STAGE_PILL[stage],
          )}
        >
          {STAGE_LABELS[stage]}
        </span>
      )}
    </NodeViewWrapper>
  )
}

/** A teammate pill in the editor: follows a rename through the directory, the stored name as fallback. */
function UserMentionView({ node }: ReactNodeViewProps) {
  const id = attributeText(node.attrs.id)
  const fallback = attributeText(node.attrs.label)
  const user = useStore((s) => s.users.find((candidate) => candidate.id === id))
  const name = user?.name ?? fallback
  return (
    <NodeViewWrapper
      as="span"
      data-user-mention={id}
      data-user-mention-view
      contentEditable={false}
      title={name}
      className={cn(USER_MENTION_PILL, 'cursor-default')}
    >
      @{name || 'Teammate'}
    </NodeViewWrapper>
  )
}

const CardRef = Node.create({
  name: 'cardRef',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      id: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-card-ref') ?? '',
        renderHTML: () => ({}),
      },
      label: {
        default: '',
        parseHTML: (element) => (element.textContent ?? '').replace(/^#/, ''),
        renderHTML: () => ({}),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'span[data-card-ref]' }]
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-card-ref': attributeText(node.attrs.id),
        class: CARD_REFERENCE_PILL,
      }),
      `#${attributeText(node.attrs.label)}`,
    ]
  },
  renderText({ node }) {
    return `#${attributeText(node.attrs.label)}`
  },
  addNodeView() {
    return ReactNodeViewRenderer(CardRefView, { as: 'span' })
  },
})

const UserMention = Node.create({
  name: 'userMention',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      id: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-user-mention') ?? '',
        renderHTML: () => ({}),
      },
      label: {
        default: '',
        parseHTML: (element) => (element.textContent ?? '').replace(/^@/, ''),
        renderHTML: () => ({}),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'span[data-user-mention]' }]
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-user-mention': attributeText(node.attrs.id),
        class: USER_MENTION_PILL,
      }),
      `@${attributeText(node.attrs.label)}`,
    ]
  },
  renderText({ node }) {
    return `@${attributeText(node.attrs.label)}`
  },
  addNodeView() {
    return ReactNodeViewRenderer(UserMentionView, { as: 'span' })
  },
})

interface SuggestionMatch {
  id: string
  label: string
  sub?: string
}

interface Suggestion {
  kind: ReferenceKind
  from: number
  to: number
  query: string
  active: number
  left: number
  top: number
  matches: SuggestionMatch[]
}

const storeResolvers = (): ReferenceResolvers => {
  const state = useStore.getState()
  return {
    card: (id) => state.items.find((item) => item.id === id)?.title,
    user: (id) => state.users.find((user) => user.id === id)?.name,
  }
}

/**
 * The card description as one rich surface, on TipTap.
 *
 * TipTap brings the editing model — a real document with a selection, undo, and the markdown input
 * rules that turn `# ` into a heading and `- ` into a list as it is typed. The value a card stores
 * is still markdown: the editor is seeded with `renderMarkdown(value)`, and `htmlToMarkdown` turns
 * the editor's HTML back into the same markdown search, history, export and the server read.
 *
 * The extensions are limited to the markdown this app can render again: blockquotes, horizontal
 * rules, strikethrough, underline and hard breaks are off, because they would round-trip into text
 * the rest of the app cannot draw. Two inline nodes add the app's own references: `@` tags a
 * teammate and `#` tags a card.
 */
export function DescriptionEditor({
  value,
  onChange,
  onFocus,
  onBlur,
  locked,
  itemId,
  onOpenCard,
}: {
  value: string
  onChange: (markdown: string) => void
  onFocus: () => void
  onBlur: () => void
  locked: boolean
  /** The card being edited, left out of its own card-reference picker. */
  itemId?: string
  /** Open a referenced card through the drawer's own board-aware navigation. */
  onOpenCard?: (id: string) => void
}) {
  const onChangeRef = useRef(onChange)
  const onFocusRef = useRef(onFocus)
  const onBlurRef = useRef(onBlur)
  const onOpenCardRef = useRef(onOpenCard)
  onChangeRef.current = onChange
  onFocusRef.current = onFocus
  onBlurRef.current = onBlur
  onOpenCardRef.current = onOpenCard

  const lastEmitted = useRef(value)
  const editorRef = useRef<ReturnType<typeof useEditor>>(null)
  const [focused, setFocused] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkError, setLinkError] = useState<string | undefined>(undefined)
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
  const suggestionRef = useRef<Suggestion | null>(null)
  suggestionRef.current = suggestion
  const dismissedRef = useRef<{ kind: ReferenceKind; from: number } | null>(null)
  const linkInput = useRef<HTMLInputElement>(null)

  const markdownOf = (ed: { getHTML(): string }) => {
    const container = document.createElement('div')
    container.innerHTML = ed.getHTML()
    return htmlToMarkdown(container)
  }

  const refreshSuggestion = (ed: NonNullable<ReturnType<typeof useEditor>>) => {
    const state = useStore.getState()
    const { selection } = ed.state
    if (
      !selection.empty ||
      selection.$from.parent.type.name === 'codeBlock' ||
      ed.isActive('code')
    ) {
      setSuggestion(null)
      return
    }
    const $from = selection.$from
    const before = $from.parent.textBetween(0, $from.parentOffset, undefined, '\uFFFC')
    const trigger = referenceQueryAt(before, before.length)
    if (!trigger) {
      dismissedRef.current = null
      setSuggestion(null)
      return
    }
    // `# ` at the start of a block is the heading shortcut: once a space follows, let the heading
    // rule take over. Before that — including just `#` — the picker opens at once, and Escape
    // dismisses it if the person meant to type something else.
    if (trigger.kind === 'card' && trigger.start === 0 && /^\s/.test(trigger.query)) {
      setSuggestion(null)
      return
    }
    const from = $from.start() + trigger.start
    const to = selection.from
    if (dismissedRef.current && dismissedRef.current.kind === trigger.kind && dismissedRef.current.from === from) {
      setSuggestion(null)
      return
    }
    dismissedRef.current = null

    const needle = trigger.query.trim().toLowerCase()
    let matches: SuggestionMatch[] = []
    if (trigger.kind === 'user') {
      matches = state.users
        .filter((user) => user.name.toLowerCase().includes(needle))
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 6)
        .map((user) => ({ id: user.id, label: user.name }))
    } else {
      const boardNameOf = (id: string) => {
        const placement = state.placements.find((candidate) => candidate.itemId === id)
        return state.boards.find((board) => board.id === placement?.boardId)?.name
      }
      matches = cardReferenceMatches(state.items, state.placements, {
        query: trigger.query,
        currentItemId: itemId,
        boardId: state.boardId,
      }).map((item) => ({
        id: item.id,
        label: item.title,
        sub: boardNameOf(item.id),
      }))
    }
    if (!matches.length) {
      setSuggestion(null)
      return
    }

    const coords = ed.view.coordsAtPos(from)
    const width = Math.min(320, window.innerWidth - 16)
    const height = Math.min(256, matches.length * 36 + 28)
    const left = Math.max(8, Math.min(coords.left, window.innerWidth - width - 8))
    let top = coords.bottom + 4
    if (top + height > window.innerHeight - 8) top = Math.max(8, coords.top - height - 4)
    setSuggestion((previous) => {
      if (
        previous &&
        previous.kind === trigger.kind &&
        previous.from === from &&
        previous.to === to &&
        previous.query === trigger.query
      ) {
        return previous
      }
      return {
        kind: trigger.kind,
        from,
        to,
        query: trigger.query,
        active: 0,
        left,
        top,
        matches,
      }
    })
  }

  const choose = (current: Suggestion, match: SuggestionMatch) => {
    const ed = editorRef.current
    if (!ed) return
    const node =
      current.kind === 'user'
        ? { type: 'userMention', attrs: { id: match.id, label: match.label } }
        : { type: 'cardRef', attrs: { id: match.id, label: match.label } }
    ed.chain()
      .focus()
      .insertContentAt({ from: current.from, to: current.to }, [node, { type: 'text', text: ' ' }])
      .run()
    dismissedRef.current = null
    setSuggestion(null)
  }

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        blockquote: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        hardBreak: false,
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
          validate: (href) => Boolean(safeMarkdownUrl(href)),
          HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
        },
      }),
      CardRef,
      UserMention,
    ],
    [],
  )

  const editor = useEditor({
    extensions,
    content: renderMarkdown(value, storeResolvers()),
    editable: !locked,
    immediatelyRender: true,
    editorProps: {
      attributes: {
        'aria-label': 'Description',
        'aria-multiline': 'true',
        'aria-readonly': String(locked),
        role: 'textbox',
        spellcheck: 'true',
        'data-description-editor': '',
        class:
          'rich-text min-h-[96px] max-h-72 overflow-auto px-3 py-2.5 text-meta leading-relaxed text-slate-700 outline-none',
      },
      handleKeyDown: (view, event) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
          event.preventDefault()
          view.dom.blur()
          return true
        }
        const current = suggestionRef.current
        if (!current) return false
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          const step = event.key === 'ArrowDown' ? 1 : -1
          setSuggestion((previous) =>
            previous
              ? {
                  ...previous,
                  active: (previous.active + step + previous.matches.length) % previous.matches.length,
                }
              : previous,
          )
          return true
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
          event.preventDefault()
          const match = current.matches[current.active] ?? current.matches[0]
          if (match) choose(current, match)
          return true
        }
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          dismissedRef.current = { kind: current.kind, from: current.from }
          setSuggestion(null)
          return true
        }
        return false
      },
    },
    onUpdate: ({ editor }) => {
      const markdown = markdownOf(editor)
      if (markdown !== lastEmitted.current) {
        lastEmitted.current = markdown
        onChangeRef.current(markdown)
      }
      refreshSuggestion(editor)
    },
    onSelectionUpdate: ({ editor }) => refreshSuggestion(editor),
    onFocus: () => {
      setFocused(true)
      onFocusRef.current()
    },
    onBlur: () => {
      setFocused(false)
      setSuggestion(null)
      dismissedRef.current = null
      onBlurRef.current()
    },
  })
  editorRef.current = editor

  // The toolbar's pressed state follows ProseMirror's selection, the way a word processor's does.
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive('bold') ?? false,
      italic: editor?.isActive('italic') ?? false,
      code: editor?.isActive('code') ?? false,
      ul: editor?.isActive('bulletList') ?? false,
      ol: editor?.isActive('orderedList') ?? false,
      heading: editor?.isActive('heading') ?? false,
    }),
  })

  // A lock can arrive after the panel opened (another tab takes the lease); the surface follows.
  useEffect(() => {
    if (!editor) return
    editor.setEditable(!locked)
    if (locked) {
      setLinkOpen(false)
      setSuggestion(null)
    }
  }, [editor, locked])

  // An outside change — another card, a remote edit — replaces the document. Never while a person
  // is typing into it: ProseMirror's own selection and undo are the truth then.
  useEffect(() => {
    if (!editor || focused) return
    if (lastEmitted.current === value) return
    editor.commands.setContent(renderMarkdown(value, storeResolvers()), { emitUpdate: false })
    lastEmitted.current = value
  }, [editor, value, focused])

  useEffect(() => {
    if (linkOpen) linkInput.current?.focus()
  }, [linkOpen])

  const openLink = () => {
    if (!editor) return
    const existing = editor.isActive('link') ? (editor.getAttributes('link').href as string | undefined) : undefined
    setLinkUrl(existing ?? '')
    setLinkError(undefined)
    setLinkOpen(true)
  }

  const cancelLink = () => {
    setLinkOpen(false)
    setLinkUrl('')
    setLinkError(undefined)
    editor?.chain().focus().run()
  }

  const applyLink = () => {
    if (!editor) return
    const href = safeMarkdownUrl(linkUrl)
    if (!href) {
      setLinkError('Enter an https, http or mailto address.')
      return
    }
    if (editor.state.selection.empty) {
      editor
        .chain()
        .focus()
        .insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] })
        .run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    }
    setLinkOpen(false)
    setLinkUrl('')
    setLinkError(undefined)
  }

  const openCardFromDescription = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement | null)?.closest(
      '[data-card-ref], [data-card-ref-view]',
    ) as HTMLElement | null
    if (!target || target.hasAttribute('data-card-missing')) return
    const id = target.getAttribute('data-card-ref')
    if (!id) return
    event.preventDefault()
    event.stopPropagation()
    onOpenCardRef.current?.(id)
  }

  return (
    <>
      <div
        onClick={openCardFromDescription}
        className={cn(
          'overflow-hidden rounded-xl border bg-surface transition',
          locked ? 'border-slate-200' : 'border-slate-200 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-400',
        )}
      >
        {!locked && (
          <div data-dense className="flex items-center gap-0.5 border-b border-slate-200 bg-slate-50/80 px-1.5 py-1 pointer-coarse:gap-1">
            <Tool label="Bold" pressed={active.bold} onPress={() => editor?.chain().focus().toggleBold().run()}>
              <Bold size={13} />
            </Tool>
            <Tool label="Italic" pressed={active.italic} onPress={() => editor?.chain().focus().toggleItalic().run()}>
              <Italic size={13} />
            </Tool>
            <Tool label="Inline code" pressed={active.code} onPress={() => editor?.chain().focus().toggleCode().run()}>
              <Code size={13} />
            </Tool>
            <Tool label="Link" onPress={openLink}>
              <Link2 size={13} />
            </Tool>
            <span aria-hidden className="mx-0.5 h-4 w-px bg-slate-200" />
            <Tool label="Bulleted list" pressed={active.ul} onPress={() => editor?.chain().focus().toggleBulletList().run()}>
              <List size={13} />
            </Tool>
            <Tool label="Numbered list" pressed={active.ol} onPress={() => editor?.chain().focus().toggleOrderedList().run()}>
              <ListOrdered size={13} />
            </Tool>
            <Tool
              label="Heading"
              pressed={active.heading}
              onPress={() => {
                if (!editor) return
                if (editor.isActive('heading')) editor.chain().focus().setParagraph().run()
                else editor.chain().focus().setHeading({ level: 2 }).run()
              }}
            >
              <Heading2 size={13} />
            </Tool>
            {focused && (
              <button
                type="button"
                data-description-done
                aria-label="Finish editing text"
                title="Finish editing text"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => editor?.view.dom.blur()}
                className="tap ml-auto inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-1.5 text-micro font-semibold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100"
              >
                <Check size={12} aria-hidden /> Done
              </button>
            )}
          </div>
        )}

        {linkOpen && !locked && (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              applyLink()
            }}
            data-dense
            className="flex items-center gap-1 border-b border-slate-200 bg-slate-50/80 px-1.5 py-1"
          >
            <input
              ref={linkInput}
              value={linkUrl}
              onChange={(event) => {
                setLinkUrl(event.target.value)
                setLinkError(undefined)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') cancelLink()
              }}
              aria-label="Link address"
              placeholder="https://…"
              className="min-w-0 flex-1 rounded-md border border-slate-200 bg-surface px-1.5 py-0.5 text-micro outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-300"
            />
            <button
              type="submit"
              className="shrink-0 rounded-md bg-solid-slate-800 px-1.5 py-0.5 text-micro font-medium text-white transition hover:bg-solid-slate-900 pointer-coarse:min-h-9 pointer-coarse:px-3"
            >
              Add
            </button>
            <button
              type="button"
              onClick={cancelLink}
              aria-label="Cancel link"
              className="grid h-5 w-5 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 pointer-coarse:h-9 pointer-coarse:w-9"
            >
              <X size={12} />
            </button>
          </form>
        )}
        {linkError && !locked && <p className="border-b border-rose-100 bg-rose-50 px-2 py-1 text-micro text-rose-700">{linkError}</p>}

        <div className="relative">
          <EditorContent editor={editor} />
          {!locked && !focused && value.trim() === '' && (
            <span
              data-description-placeholder
              className="pointer-events-none absolute left-3 top-2.5 text-meta text-slate-500"
              aria-hidden
            >
              Add a description…
            </span>
          )}
          {locked && value.trim() === '' && (
            <span className="pointer-events-none absolute left-3 top-2.5 text-meta text-slate-500">No description.</span>
          )}
        </div>
      </div>

      {suggestion && !locked && (
        <div
          data-reference-picker
          data-reference-kind={suggestion.kind}
          role="listbox"
          aria-label={suggestion.kind === 'user' ? 'Mention a teammate' : 'Reference a card'}
          style={{
            position: 'fixed',
            left: suggestion.left,
            top: suggestion.top,
            width: Math.min(320, window.innerWidth - 16),
          }}
          className="z-[60] max-h-64 overflow-y-auto rounded-lg border border-slate-300 bg-surface py-1 shadow-xl"
        >
          {suggestion.matches.map((match, index) => (
            <button
              key={match.id}
              type="button"
              role="option"
              aria-selected={index === suggestion.active}
              data-reference-option={match.id}
              onMouseDown={(event) => {
                // Keeping the editor focused keeps the selection and the save path intact. Stop the
                // press here as well: choosing removes this picker before a document-level outside
                // click could put it in a detached tree and mistake the card drawer for board ground.
                event.preventDefault()
                event.stopPropagation()
                choose(suggestion, match)
              }}
              onMouseEnter={() => setSuggestion((prev) => (prev ? { ...prev, active: index } : prev))}
              className={cn(
                'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition pointer-coarse:min-h-11',
                index === suggestion.active ? 'bg-indigo-50 text-indigo-800' : 'text-slate-700 hover:bg-slate-50',
              )}
            >
              {suggestion.kind === 'user' ? (
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-solid-slate-700 text-micro font-bold text-white">
                  {initialsOf(match.label)}
                </span>
              ) : (
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-500 ring-1 ring-slate-200">
                  <Hash size={12} />
                </span>
              )}
              <span className="min-w-0 flex-1 truncate font-medium">
                {suggestion.kind === 'user' ? '@' : '#'}
                {match.label}
              </span>
              {match.sub && (
                <span className="max-w-[45%] shrink-0 truncate text-micro text-slate-500">{match.sub}</span>
              )}
            </button>
          ))}
          <div className="flex items-center gap-1 border-t border-slate-100 px-2.5 py-1 text-micro text-slate-500">
            {suggestion.kind === 'user' ? <AtSign size={11} /> : <Hash size={11} />}
            <span>
              {suggestion.kind === 'user'
                ? '↑↓ choose · Enter inserts · Esc closes'
                : '↑↓ choose · Enter references · Esc closes'}
            </span>
          </div>
        </div>
      )}
    </>
  )
}

/** One toolbar control: the press keeps the selection, so the command acts on what was selected. */
function Tool({
  label,
  pressed,
  onPress,
  disabled,
  children,
}: {
  label: string
  pressed?: boolean
  onPress: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      disabled={disabled}
      onPointerDown={(event) => event.preventDefault()}
      onClick={onPress}
      className={cn(
        'grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 disabled:opacity-40 pointer-coarse:h-9 pointer-coarse:w-9',
        pressed && 'bg-slate-200 text-slate-900',
      )}
    >
      {children}
    </button>
  )
}
