import domino from '@mixmark-io/domino'
import TurndownService from 'turndown'
import { safeMarkdownUrl } from '../../src/lib/richText.ts'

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
 * - images: a relative source becomes the text `[Image: <file name>]`; a remote one is dropped (tracking
 *   pixels and logos of pasted e-mails), and so is one with a `data:` address or no file name; a dropped one is
 *   counted. The image files themselves are not carried over;
 * - `oembed`: a link to its `url`;
 * - underline, strike-through: the text stays, the mark goes;
 * - block quote and horizontal rule: plain paragraphs;
 * - links: `mailto:`, `http:` and `https:` stay links (the Toolkit renders no others); a `tel:` link becomes
 *   text that keeps the number, a relative link keeps its text only;
 * - `&nbsp;` is a normal space; runs of blank lines collapse.
 *
 * The result is written for the Toolkit's description editor, which loads `renderMarkdown(value)` and
 * writes back `htmlToMarkdown(...)` (see `roundtrip.ts`): a description the editor would rewrite is
 * rewritten by the client the first time somebody opens the card. So the text is already in the form
 * that round trip leaves alone:
 * - every block (paragraph, heading, code block, list) is separated from the next by one blank line,
 *   only the lines of one list follow each other directly; a line break is a new paragraph;
 * - headings go to level 3 at most, numbered lists count from 1, lines have no blanks at either end
 *   and no runs of blanks, empty list items are left out;
 * - the renderer reads any two `*` as emphasis and has no escape, so a literal `*` becomes U+2217;
 * - a line of plain text that would read as a list or heading (`- x`, `1. x`, `# x`) gets a U+2060 WORD
 *   JOINER after its marker, which nothing shows;
 * - a link target is the URL as the editor writes it (`new URL(...).href`), with `(`, `)` and `*` encoded;
 * - bold and italics are written per run of text, as the editor reads them: nested or neighbouring marks of
 *   one kind are one mark, a mark around a link goes inside it, code takes no other mark and no link.
 */

const CELL_END = '\uE000'
// Marks of the structure the rules write; the pass at the end (`canonical`) takes them out again.
const BULLET = '\uE001'
const ORDERED = '\uE002'
const HEADING = '\uE003'
const FENCE = '\uE004'
const IMAGE_END = '\uE005'
const MARKS = /[\uE000-\uE005]/g
const STAR = '\u2217'
const JOINER = '\u2060'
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
  return href.replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\*/g, '%2A')
}

/** What the conversion in progress changed beyond the markup: stars replaced, lines protected, list numbers dropped, images left out. */
let stars = 0
let protectedLines = 0
let droppedNumbers = 0
let linksAsText = 0
let droppedImages = 0
const unstar = (text: string): string =>
  text.replace(/\*/g, () => {
    stars += 1
    return STAR
  })

/**
 * Text that the Toolkit would read as a link, `[text](address)`, typed into the source as it is. The
 * address goes the way it comes back from the editor when the Toolkit takes it; when it does not take
 * it, U+2060 between `]` and `(` keeps it from being thrown away.
 */
function literalLinks(text: string): string {
  return text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, address: string) => {
    const safe = safeMarkdownUrl(address)
    if (safe) return `[${label}](${target(safe)})`
    protectedLines = 1
    return `[${label}]${JOINER}(${address})`
  })
}

/** An address without a scheme that is meant as a web address (`www.x.invalid/page`), not a file or a path. */
const FILE_ENDING = /\.(html?|php|aspx?|pdf|png|jpe?g|gif|txt|docx?|xlsx?|zip|css|js)$/i
function looksLikeHost(href: string): boolean {
  if (/^www\./i.test(href)) return true
  const host = href.split(/[/?#]/)[0]!
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(host) && !FILE_ENDING.test(host)
}

const INLINE_MARKS = new Set(['STRONG', 'B', 'EM', 'I', 'A', 'CODE'])
function insideMark(node: { parentNode: unknown }): boolean {
  for (let up = node.parentNode as { nodeName: string; parentNode: unknown } | null; up; up = up.parentNode as typeof up | null) {
    if (INLINE_MARKS.has(up.nodeName)) return true
  }
  return false
}

/** A phone link as text: the label if it already shows the number, else the label with the number after it. */
function telText(label: string, href: string): string {
  let number = href.replace(/^tel:/i, '').trim()
  try {
    number = decodeURIComponent(number)
  } catch {
    // keep it as written
  }
  number = unstar(number)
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
  // The Toolkit's Markdown has no escapes (a backslash would show as one), and it reads any two stars
  // as emphasis: a literal star is another character. Nothing else is escaped.
  service.escape = (text) => literalLinks(unstar(text))
  service.remove(['style', 'script', 'head'])

  service.addRule('link', {
    filter: (node) => node.nodeName === 'A',
    replacement: (content, node) => {
      const href = (node as Element).getAttribute('href')?.trim() ?? ''
      const label = content.trim().replace(/[[\]]/g, '').replace(/\s*\n\s*/g, ' ')
      if (/^tel:/i.test(href)) return telText(label, href)
      if (!href) return label
      // The address as the editor writes it back, so that opening the card changes nothing.
      const web = KEPT_SCHEMES.test(href) || (!/^[a-z][a-z0-9+.-]*:/i.test(href) && looksLikeHost(href))
      const safe = web ? safeMarkdownUrl(href) : undefined
      if (safe) return `[${label || unstar(safe)}](${target(safe)})`
      // An address the Toolkit would not link stays, behind the text.
      linksAsText = 1
      const shown = unstar(href.replace(/\s+/g, ' '))
      return !label ? shown : label.includes(shown) ? label : `${label} (${shown})`
    },
  })

  service.addRule('image', {
    filter: 'img',
    replacement: (_content, node) => {
      const src = (node as Element).getAttribute('src')?.trim() ?? ''
      // A scheme, or `//host/...`, is somebody else's server: not a file of this card.
      const name = isRelative(src) ? fileNameOf(src) : ''
      if (!name) {
        droppedImages = 1
        return ''
      }
      const shown = unstar(name)
      return `[Image: ${shown}]${IMAGE_END}`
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
      // The Toolkit has no list item of several lines: a break or a paragraph inside an item is a blank.
      // Nested items stay lines of their own, after the text of the item; text that follows a nested
      // list in the source stays behind it, as a paragraph.
      const lines = content.split('\n')
      const nestedLine = (line: string) => line.startsWith(BULLET) || line.startsWith(ORDERED)
      const clean = (line: string) => line.replace(/[\uE000-\uE004]/g, '').trim()
      let text: string
      let rest: string[] = []
      if (content.includes(FENCE)) {
        text = content.replace(/^\n+/, '').replace(/\n+$/, '')
      } else {
        let head: string[] = []
        let run: string[] = []
        let seenNested = false
        const flush = () => {
          if (run.length > 0) rest.push(run.join(' '))
          run = []
        }
        for (const line of lines) {
          if (nestedLine(line)) {
            if (!seenNested) {
              head = run
              run = []
              seenNested = true
            } else flush()
            rest.push(line)
          } else if (clean(line)) run.push(clean(line))
        }
        if (seenNested) flush()
        else head = run
        text = head.join(' ')
      }
      const body = [text, ...rest].filter(Boolean).join('\n')
      if (!body) return ''
      const parent = node.parentNode as Element | null
      let prefix = `${BULLET}- `
      // The editor numbers a list from 1 whatever `start` says.
      if (parent?.nodeName === 'OL') {
        const siblings = Array.from(parent.children) as Element[]
        const start = parent.getAttribute('start')
        if (start !== null && start.trim() !== '' && Number.isFinite(Number(start)) && Number(start) !== 1) droppedNumbers = 1
        const splits = (item: Element) => all(item, 'li').some((li) => (li.textContent ?? '').trim() !== '') || all(item, 'pre').length > 0
        if (siblings.some(splits)) {
          // The Toolkit has no nested lists, so a numbered list whose items hold a list or a block cannot be
          // one list: the numbers stay as text, the line protected like a typed one.
          const number = siblings.slice(0, siblings.indexOf(node as Element)).filter((item) => (item.textContent ?? '').trim() !== '').length + 1
          prefix = `${ORDERED}${number}.${JOINER} `
        } else prefix = `${ORDERED}${siblings.indexOf(node as Element) + 1}. `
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

  service.addRule('heading', {
    filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    replacement: (content, node) => {
      // The editor has three heading levels; a deeper one would load as a paragraph.
      const level = Math.min(3, Number(node.nodeName[1]))
      const text = content.replace(/\s*\n\s*/g, ' ').trim()
      return text ? `\n\n${HEADING}${'#'.repeat(level)} ${text}\n\n` : ''
    },
  })
  service.addRule('codeBlock', {
    filter: 'pre',
    replacement: (_content, node) => {
      const code = (node.textContent ?? '').replace(/\n$/, '')
      return code.trim() ? `\n\n${FENCE}\`\`\`\n${code}\n${FENCE}\`\`\`\n\n` : ''
    },
  })
  service.addRule('code', {
    filter: (node) => node.nodeName === 'CODE' && node.parentNode?.nodeName !== 'PRE',
    replacement: (_content, node) => {
      const code = unstar((node.textContent ?? '').replace(/\s*\n\s*/g, ' ')).trim()
      return code ? `\`${code}\`` : ''
    },
  })
  // A line break is a new paragraph; inside a mark it would cut the mark in two, so it is a space there.
  service.addRule('lineBreak', {
    filter: 'br',
    replacement: (_content, node) => (insideMark(node) ? ' ' : '\n'),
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
  return convertToMarkdown(html).markdown
}

/**
 * As `htmlToMarkdown`, with what it changed beyond the markup: the number of literal stars replaced, and
 * whether a line was protected by U+2060, a list number other than 1 was dropped, an address was written
 * as text or an image was left out (one that is not written as `[Image: <file name>]`).
 */
export function convertToMarkdown(html: string): {
  markdown: string
  stars: number
  protectedLines: boolean
  droppedNumbers: boolean
  linksAsText: boolean
  droppedImages: boolean
} {
  service ??= makeService()
  stars = 0
  protectedLines = 0
  droppedNumbers = 0
  linksAsText = 0
  droppedImages = 0
  const prepared = html
    .replace(MARKS, '')
    .replace(/<oembed\b[^>]*?\burl\s*=\s*(["'])(.*?)\1[^>]*>(?:\s*<\/oembed>)?/gi, (_m, _q, url: string) => {
      const safe = decode(url).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      return `<a href="${safe}">${safe}</a>`
    })
    .replace(/&nbsp;|\u00a0/g, ' ')
  const root = domino.createDocument(`<!doctype html><html><body>${prepared}</body></html>`).body
  normalise(root)
  const markdown = canonical(service.turndown(root as unknown as TurndownService.Node))
  return { markdown, stars, protectedLines: protectedLines > 0, droppedNumbers: droppedNumbers > 0, linksAsText: linksAsText > 0, droppedImages: droppedImages > 0 }
}

// ---- the tree the rules walk ---------------------------------------------------------------------

const all = (root: Element, selector: string): Element[] => Array.prototype.slice.call(root.querySelectorAll(selector)) as Element[]

function unwrap(node: Node): void {
  const parent = node.parentNode
  if (!parent) return
  while (node.firstChild) parent.insertBefore(node.firstChild, node)
  parent.removeChild(node)
}

const isRelative = (src: string): boolean => src.trim() !== '' && !/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(src.trim())
const blank = (node: Node | null): boolean => node?.nodeType === 3 && !(node.textContent ?? '').trim()
const addressOf = (link: Element): string | undefined => {
  const href = link.getAttribute('href')?.trim() ?? ''
  return KEPT_SCHEMES.test(href) ? safeMarkdownUrl(href) : undefined
}

/** A run of text with one mark set: `<strong>`, `<em>` or `<strong><em>`, tagged so that neighbours can be joined. */
const RUN = 'data-kz-run'
const runOf = (node: Node | null): string | null => (node?.nodeType === 1 ? (node as Element).getAttribute(RUN) : null)
const innermost = (run: Element): Element => (run.firstChild?.nodeType === 1 && (run.firstChild as Element).hasAttribute(RUN + '-inner') ? (run.firstChild as Element) : run)

/**
 * The tree as the editor reads it, so that the markdown of it is the markdown the editor writes back:
 * - spans and the like carry nothing, so they go; code takes no link and no other mark;
 * - a link with nothing to show is left out, neighbouring links to one address are one link;
 * - bold and italics belong to runs of text: nested marks of one kind are one mark, a mark around a link
 *   or around part of another mark is cut into the runs it covers, and runs of one kind next to each other
 *   (or with only blanks between) are one run.
 */
function normalise(root: Element): void {
  for (const el of all(root, 'span, u, s, strike, del, ins, font, mark, sub, sup, small, big')) unwrap(el)
  for (const el of all(root, 'a code')) unwrap(el)
  // Text that follows a list inside an item starts a line of its own.
  for (const list of all(root, 'ul, ol')) {
    if (list.parentNode?.nodeName === 'LI' && list.nextSibling) list.parentNode.insertBefore(list.ownerDocument.createElement('br'), list.nextSibling)
  }
  // An item with nothing in it is no item.
  for (const li of all(root, 'li')) {
    if ((li.textContent ?? '').trim() === '' && all(li, 'img, input, li').length === 0) li.parentNode?.removeChild(li)
  }

  for (const link of all(root, 'a')) {
    if ((link.textContent ?? '').trim() !== '') continue
    const images = all(link, 'img')
    if (images.length === 0) {
      link.parentNode?.removeChild(link)
      continue
    }
    // A link that holds only an image: the alternative text, else what the image rule writes, else the address.
    const image = images[0]!
    const alt = (image.getAttribute('alt') ?? '').trim()
    const src = (image.getAttribute('src') ?? '').trim()
    // Only a relative image with a name is the card's own file; anything else stands in for one that is gone.
    if (!isRelative(src) || !fileNameOf(src)) droppedImages = 1
    const label = alt || (isRelative(src) ? `Image: ${fileNameOf(src)}` : (link.getAttribute('href') ?? '').trim())
    if (!label) {
      link.parentNode?.removeChild(link)
      continue
    }
    while (link.firstChild) link.removeChild(link.firstChild)
    link.appendChild(link.ownerDocument.createTextNode(label))
  }
  for (const link of all(root, 'a')) {
    const address = addressOf(link)
    while (address && link.nextSibling?.nodeName === 'A' && addressOf(link.nextSibling as Element) === address) {
      const next = link.nextSibling
      while (next.firstChild) link.appendChild(next.firstChild)
      next.parentNode?.removeChild(next)
    }
  }
  // Which marks each text has, read before the marks come off.
  const texts: { text: Node; bold: boolean; italic: boolean }[] = []
  const walk = (node: Node, bold: boolean, italic: boolean, code: boolean) => {
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (child.nodeType === 3) {
        if (!code && (bold || italic) && (child.textContent ?? '').trim()) texts.push({ text: child, bold, italic })
      } else if (child.nodeType === 1) {
        const name = child.nodeName
        walk(child, bold || name === 'STRONG' || name === 'B', italic || name === 'EM' || name === 'I', code || name === 'CODE')
      }
    }
  }
  walk(root, false, false, false)
  for (const el of all(root, 'strong, b, em, i')) unwrap(el)
  for (const code of all(root, 'code')) {
    if (code.parentNode?.nodeName === 'PRE') continue
    while (code.nextSibling?.nodeName === 'CODE') {
      const next = code.nextSibling
      while (next.firstChild) code.appendChild(next.firstChild)
      next.parentNode?.removeChild(next)
    }
  }
  const document = root.ownerDocument
  for (const { text, bold, italic } of texts) {
    const outer = document.createElement(bold ? 'strong' : 'em')
    outer.setAttribute(RUN, `${bold ? 'b' : ''}${italic ? 'i' : ''}`)
    let inner = outer
    if (bold && italic) {
      inner = document.createElement('em')
      inner.setAttribute(RUN + '-inner', '')
      outer.appendChild(inner)
    }
    text.parentNode?.insertBefore(outer, text)
    inner.appendChild(text)
  }
  for (const parent of [root, ...all(root, '*')]) {
    let child = parent.firstChild
    while (child) {
      const kind = runOf(child)
      let probe = child.nextSibling
      const gap: Node[] = []
      while (blank(probe)) {
        gap.push(probe!)
        probe = probe!.nextSibling
      }
      if (kind && probe && runOf(probe) === kind) {
        const into = innermost(child as Element)
        for (const space of gap) into.appendChild(space)
        const from = innermost(probe as Element)
        while (from.firstChild) into.appendChild(from.firstChild)
        probe.parentNode?.removeChild(probe)
        continue
      }
      child = child.nextSibling
    }
  }
}

type Kind = 'blank' | 'bullet' | 'ordered' | 'other'

/**
 * The lines the rules wrote, in the form the editor leaves alone: marks out, blanks collapsed and
 * trimmed outside code blocks, one blank line between blocks (the lines of one list excepted), a
 * line of text that looks like a list or heading kept apart from them.
 */
function canonical(raw: string): string {
  const out: string[] = []
  let previous = 'blank' as Kind
  let fenced = false
  let ordinal = 0
  const add = (line: string, kind: Exclude<Kind, 'blank'>) => {
    const sameList = (kind === 'bullet' || kind === 'ordered') && kind === previous
    if (out.length > 0 && previous !== 'blank' && !sameList) out.push('')
    out.push(line)
    previous = kind
  }
  for (const line of raw.replace(/\u00a0/g, ' ').split('\n')) {
    if (line.startsWith(FENCE)) {
      if (!fenced) add('```', 'other')
      else {
        out.push('```')
        previous = 'other'
      }
      fenced = !fenced
      continue
    }
    if (fenced) {
      out.push(line)
      continue
    }
    // A `(` right after `[Image: …]` would read as the address of a link.
    const tidy = (text: string) => text.replace(/\s+/g, ' ').replace(/\uE005\(/g, ' (').replace(/\uE005/g, '').trim()
    if (line.startsWith(BULLET) || line.startsWith(ORDERED)) {
      const kind = line.startsWith(BULLET) ? 'bullet' : 'ordered'
      const body = tidy(line.slice(1).replace(/^(- |\d+\. )/, ''))
      if (!body) continue
      // An item of a numbered list that holds a sublist: the number stays as protected text.
      if (kind === 'ordered' && /^\d+\.\u2060 /.test(line.slice(1))) {
        protectedLines = 1
        add(body, 'other')
        continue
      }
      // A list the text of an item cut in two starts again at 1, as the editor reads it.
      ordinal = kind === 'ordered' ? (previous === 'ordered' ? ordinal + 1 : 1) : 0
      add(`${kind === 'ordered' ? `${ordinal}. ` : '- '}${body}`, kind)
    } else if (line.startsWith(HEADING)) {
      add(tidy(line.slice(1)), 'other')
    } else {
      const text = tidy(line)
      if (!text) {
        previous = previous === 'blank' ? 'blank' : 'other'
        continue
      }
      const guarded = text.replace(/^(#{1,6}|[-*]|\d+\.)(?=\s)/, `$1${JOINER}`)
      if (guarded !== text) protectedLines = 1
      add(guarded, 'other')
    }
  }
  return out.join('\n').trim()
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

/** The blocks whose end is a line break in plain text, as `<br>` is. */
const TEXT_BLOCKS = new Set(['P', 'DIV', 'LI', 'TR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE', 'UL', 'OL', 'TABLE'])

/** The file name of an image source, `undefined` for a `data:` address or one without a name. */
function imageName(src: string): string | undefined {
  if (/^data:/i.test(src)) return undefined
  return fileNameOf(src.replace(/^[a-z][a-z0-9+.-]*:/i, '').replace(/^\/\/[^/?#]*/, '')) || undefined
}

/**
 * A link as plain text: the label with the address behind it, `Label (address)`; only the label when it
 * shows the address already, only the address when there is no label. A phone or mail address loses its
 * scheme and its percent-encoding, so the number or the address reads as it is.
 */
function linkText(label: string, href: string): string {
  let shown = href
  const scheme = /^(tel|mailto):/i.exec(href)?.[1]?.toLowerCase()
  if (scheme) {
    shown = href.slice(scheme.length + 1)
    try {
      shown = decodeURIComponent(shown)
    } catch {
      // keep it as written
    }
    shown = shown.trim()
  }
  if (!shown) return label
  if (!label) return shown
  if (label.includes(shown)) return label
  const digits = shown.replace(/\D/g, '')
  if (scheme === 'tel' && digits && label.replace(/\D/g, '').includes(digits)) return label
  return `${label} (${shown})`
}

/**
 * Plain text for a checklist point, a comment, a block reason or a note, with what it had to leave out:
 * tags stripped, entities decoded, `<br>` and the end of a paragraph (or any block) a line break, trimmed.
 * Nothing that a person wrote is lost: a link keeps its address (`linkText`), an image is `[Image: <file
 * name>]`, a check box is `[x] ` or `[ ] ` in front of its point, and a literal `<` or `>` in the text stays.
 * `droppedImages` counts the images that have no name to show (a `data:` address, or none at all).
 */
export function convertToText(html: string): { text: string; droppedImages: number } {
  let dropped = 0
  const textOf = (node: Node): string => {
    let out = ''
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (child.nodeType === 3) {
        out += (child.textContent ?? '').replace(/[ \t\n\r\f]+/g, ' ')
        continue
      }
      if (child.nodeType !== 1) continue
      const el = child as Element
      switch (el.nodeName) {
        case 'STYLE':
        case 'SCRIPT':
        case 'HEAD':
          break
        case 'BR':
          out += '\n'
          break
        case 'IMG': {
          const name = imageName((el.getAttribute('src') ?? '').trim())
          if (name) out += `[Image: ${name}]`
          else dropped += 1
          break
        }
        case 'INPUT':
          if ((el.getAttribute('type') ?? '').toLowerCase() === 'checkbox') out += el.hasAttribute('checked') ? '[x] ' : '[ ] '
          break
        case 'A':
          out += linkText(textOf(el).trim(), (el.getAttribute('href') ?? '').trim())
          break
        default:
          out += textOf(el)
          if (TEXT_BLOCKS.has(el.nodeName)) out += '\n'
      }
    }
    return out
  }
  const root = domino.createDocument(`<!doctype html><html><body>${html}</body></html>`).body
  const text = textOf(root as unknown as Node)
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{2,}/g, '\n')
    .trim()
  return { text, droppedImages: dropped }
}

/** As `convertToText`, the text alone. */
export function htmlToText(html: string): string {
  return convertToText(html).text
}
