import TurndownService from 'turndown'

/**
 * Kanbanize writes descriptions, subtasks and comments as HTML. The Toolkit stores Markdown and
 * renders only a small part of it (headings, links, lists, bold, italics, code), line by line, so
 * the conversion keeps to that part and flattens the rest. Turndown does the walking; it runs on
 * `@mixmark-io/domino` under Node, so no browser DOM is needed.
 *
 * What the real export holds (counted, see export-aufbau.md) and what becomes of it:
 * - tables, mostly layout tables of pasted e-mails: one line of cell texts per row, joined with ` | `,
 *   empty cells and empty rows dropped;
 * - to-do entries (`todo-list`): list items that start with `[x] ` or `[ ] `;
 * - images: a relative source becomes the text `[Bild: <file name>]`; a remote one is dropped (tracking
 *   pixels and logos of pasted e-mails);
 * - `oembed`: a link to its `url`;
 * - underline, strike-through: the text stays, the mark goes;
 * - block quote and horizontal rule: plain paragraphs;
 * - links: `mailto:`, `http:` and `https:` stay links (the Toolkit renders no others); a `tel:` link becomes
 *   text that keeps the number, a relative link keeps its text only;
 * - `&nbsp;` is a normal space; runs of blank lines collapse.
 */

/** The part of a DOM element the rules read; the DOM types are not in this project's Node setup. */
interface Element {
  getAttribute(name: string): string | null
  hasAttribute(name: string): boolean
  nodeName: string
  children: ArrayLike<unknown>
}

const CELL_END = '\uE000'
const KEPT_SCHEMES = /^(https?|mailto):/i

/** `a/b/file%20x.png?v=1` → `file x.png`. */
function fileNameOf(src: string): string {
  const last = src.split(/[?#]/)[0]!.split('/').filter(Boolean).pop() ?? ''
  try {
    return decodeURIComponent(last)
  } catch {
    return last
  }
}

/** A link target that survives the Toolkit's renderer, which stops a target at a space or `)`. */
function target(href: string): string {
  return href.replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29')
}

/** A phone link as text: the label if it already shows the number, else the label with the number after it. */
function telText(label: string, href: string): string {
  let number = href.replace(/^tel:/i, '').trim()
  try {
    number = decodeURIComponent(number)
  } catch {
    // keep it as written
  }
  const digits = number.replace(/\D/g, '')
  if (!label) return number
  if (!digits) return label
  if (digits && label.replace(/\D/g, '').includes(digits)) return label
  return `${label} (${number})`
}

function makeService(): TurndownService {
  const service = new TurndownService({
    headingStyle: 'atx',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
    strongDelimiter: '**',
    br: '',
  })
  // The Toolkit's Markdown has no escapes: a backslash would show as a backslash.
  service.escape = (text) => text
  service.remove(['style', 'script', 'head'])

  service.addRule('link', {
    filter: (node) => node.nodeName === 'A',
    replacement: (content, node) => {
      const href = (node as Element).getAttribute('href')?.trim() ?? ''
      const label = content.trim().replace(/[[\]]/g, '')
      if (/^tel:/i.test(href)) return telText(label, href)
      if (!KEPT_SCHEMES.test(href)) return label
      return `[${label || href}](${target(href)})`
    },
  })

  service.addRule('image', {
    filter: 'img',
    replacement: (_content, node) => {
      const src = (node as Element).getAttribute('src')?.trim() ?? ''
      // A scheme, or `//host/...`, is somebody else's server: not a file of this card.
      if (!src || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(src)) return ''
      const name = fileNameOf(src)
      if (!name) return ''
      // A `(` right after the brackets would read as the target of a link.
      const next = (node as unknown as { nextSibling: { nodeType: number; textContent: string | null } | null }).nextSibling
      return `[Bild: ${name}]${next?.nodeType === 3 && next.textContent?.startsWith('(') ? ' ' : ''}`
    },
  })

  service.addRule('checkbox', {
    filter: (node) => node.nodeName === 'INPUT' && (node as Element).getAttribute('type') === 'checkbox',
    replacement: (_content, node) => ((node as Element).hasAttribute('checked') ? '[x] ' : '[ ] '),
  })

  // Lists are line based in the Toolkit: a nested item is a line of its own, not an indented one.
  service.addRule('listItem', {
    filter: 'li',
    replacement: (content, node) => {
      const body = content.replace(/^\n+/, '').replace(/\n+$/, '').replace(/\n{2,}/g, '\n')
      const parent = node.parentNode as Element | null
      let prefix = '- '
      if (parent?.nodeName === 'OL') {
        const start = Number(parent.getAttribute('start') ?? 1)
        const index = Array.prototype.indexOf.call(parent.children, node)
        prefix = `${(Number.isFinite(start) ? start : 1) + index}. `
      }
      return `${prefix}${body}${node.nextSibling ? '\n' : ''}`
    },
  })

  // Tables: a line per row, the cell texts joined with ` | `.
  service.addRule('cell', {
    filter: ['td', 'th'],
    replacement: (content) => `${content.trim().replace(/\s*\n+\s*/g, ' ')}${CELL_END}`,
  })
  service.addRule('row', {
    filter: 'tr',
    replacement: (content) => {
      const cells = content
        .split(CELL_END)
        .map((cell) => cell.replace(/\s+/g, ' ').trim())
        .filter(Boolean)
      return cells.length > 0 ? `\n${cells.join(' | ')}\n` : ''
    },
  })
  service.addRule('table', {
    filter: ['table', 'thead', 'tbody', 'tfoot', 'caption', 'colgroup', 'col'],
    replacement: (content) => `\n\n${content.trim()}\n\n`,
  })

  service.addRule('quote', {
    filter: 'blockquote',
    replacement: (content) => `\n\n${content.trim()}\n\n`,
  })
  service.addRule('rule', {
    filter: 'hr',
    replacement: () => '\n\n',
  })
  return service
}

let service: TurndownService | undefined

/**
 * Markdown for a description. An `oembed` element carries nothing but its `url`, and turndown skips
 * empty elements before any rule sees them, so it becomes a link first.
 */
export function htmlToMarkdown(html: string): string {
  service ??= makeService()
  const prepared = html
    .replace(/<oembed\b[^>]*?\burl\s*=\s*(["'])(.*?)\1[^>]*>(?:\s*<\/oembed>)?/gi, (_m, _q, url: string) => {
      const safe = decode(url).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      return `<a href="${safe}">${safe}</a>`
    })
    .replace(/&nbsp;|\u00a0/g, ' ')
  return service
    .turndown(prepared)
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === '#') {
      const code = name[1]!.toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole
    }
    return ENTITIES[name.toLowerCase()] ?? whole
  })
}

/**
 * Plain text for a checklist point or a comment: tags stripped, entities decoded, `<br>` and the end
 * of a paragraph (or any block) a line break, trimmed.
 */
export function htmlToText(html: string): string {
  const text = html
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/<br\s*\/?>|<\/(p|div|li|tr|h[1-6]|blockquote|pre|ul|ol|table)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
  return decode(text)
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{2,}/g, '\n')
    .trim()
}
