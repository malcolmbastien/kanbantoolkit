import domino from '@mixmark-io/domino'
import { getSchema } from '@tiptap/core'
import { DOMParser as ModelParser, DOMSerializer } from '@tiptap/pm/model'
import StarterKit from '@tiptap/starter-kit'
import { renderMarkdown } from '../../src/lib/markdown.ts'
import { htmlToMarkdown, safeMarkdownUrl } from '../../src/lib/richText.ts'

/**
 * What the Toolkit's description editor does to a description it merely opens.
 *
 * The editor (`src/components/DescriptionEditor.tsx`) is seeded with `renderMarkdown(value)`, and its
 * HTML goes back through `htmlToMarkdown`; when the result differs from the stored text the client
 * writes the card. This runs the same functions, with the same TipTap schema (the extensions the
 * editor configures) for the document model in between, on `@mixmark-io/domino` instead of a browser.
 * Nothing here re-implements a rule: a description is a fixed point when `editorRoundTrip(md) === md`.
 *
 * What it cannot see: the editor's input rules, selection and plugins (they act on typing, not on
 * loading), and a browser's own HTML parser (domino stands in for it).
 */

const window = domino.createWindow('<!doctype html><html><body></body></html>')

// `richText.ts` reads these as globals, as a browser has them.
const globals = globalThis as unknown as Record<string, unknown>
for (const name of ['Node', 'HTMLElement', 'HTMLLIElement']) globals[name] ??= (window as unknown as Record<string, unknown>)[name]

// A browser's collections are iterable (`[...node.children]` in `richText.ts`, `[...element.classList]`
// in TipTap's code block), domino's are not: they get the array iterator, which they can serve as
// they are indexed and have a length.
const probe = window.document.createElement('div')
for (const collection of [probe.children, probe.childNodes, probe.classList]) {
  const prototype = Object.getPrototypeOf(collection) as { [Symbol.iterator]?: unknown }
  prototype[Symbol.iterator] ??= Array.prototype[Symbol.iterator]
}

// The editor's own configuration (`DescriptionEditor.tsx`).
const schema = getSchema([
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
      validate: (href: string) => Boolean(safeMarkdownUrl(href)),
      HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
    },
  }),
])

/** The markdown the editor would hand back after loading `markdown` and nothing else. */
export function editorRoundTrip(markdown: string): string {
  const source = window.document.createElement('div')
  source.innerHTML = renderMarkdown(markdown)
  const doc = ModelParser.fromSchema(schema).parse(source as unknown as Node)
  const fragment = DOMSerializer.fromSchema(schema).serializeFragment(doc.content, { document: window.document as unknown as Document })
  const container = window.document.createElement('div')
  container.appendChild(fragment as unknown as Node)
  return htmlToMarkdown(container as unknown as HTMLElement)
}
