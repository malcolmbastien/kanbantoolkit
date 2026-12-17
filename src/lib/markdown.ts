import {
  parseReferenceTarget,
  unescapeReferenceLabel,
  type ReferenceResolvers,
} from '../domain/references'
import { CARD_REFERENCE_PILL, USER_MENTION_PILL } from './referenceMarkup'
import { safeMarkdownUrl } from './richText'

const escHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escAttr = (s: string) => escHtml(s).replace(/"/g, '&quot;')

/**
 * Minimal, dependency-free markdown → HTML for the card description preview.
 * Input is escaped first, so the output is safe to inject.
 *
 * Reference links (`card:` and `user:`) become inline chips with the target as attributes; the
 * optional resolvers supply the target's current label when the caller knows the workspace.
 */
export function renderMarkdown(md: string, resolvers?: ReferenceResolvers): string {
  const esc = escHtml

  // Pull fenced code blocks out first so their contents aren't parsed as markdown.
  const blocks: string[] = []
  let text = md.replace(/```([\s\S]*?)```/g, (_m, code: string) => {
    blocks.push(`<pre class="overflow-x-auto rounded bg-slate-100 p-2 text-[11px]"><code>${esc(code.replace(/^\n/, ''))}</code></pre>`)
    return `@@CB${blocks.length - 1}@@`
  })

  text = esc(text)
  text = text.replace(/`([^`]+)`/g, '<code class="rounded bg-slate-100 px-1">$1</code>')
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  text = text.replace(/\[((?:\\.|[^\]\\])+)\]\(([^)\s]+)\)/g, (_match, label: string, target: string) => {
    const ref = parseReferenceTarget(target)
    if (ref) {
      // The label has already been escaped with the document; a resolver answers in plain text,
      // so escape that separately rather than escaping the stored label twice.
      const fallback = unescapeReferenceLabel(label)
      if (ref.kind === 'card') {
        const current = resolvers?.card?.(ref.id)
        const shown = current === undefined ? fallback : esc(current)
        const title = current === undefined ? fallback.replace(/"/g, '&quot;') : escAttr(current)
        return `<span class="${CARD_REFERENCE_PILL}" data-card-ref="${escAttr(ref.id)}" title="${title}">#${shown}</span>`
      }
      const current = resolvers?.user?.(ref.id)
      const shown = current === undefined ? fallback : esc(current)
      const title = current === undefined ? fallback.replace(/"/g, '&quot;') : escAttr(current)
      return `<span class="${USER_MENTION_PILL}" data-user-mention="${escAttr(ref.id)}" title="${title}">@${shown}</span>`
    }
    // The text was escaped as a whole, so the address is `&amp;`-spelled here: read it as the address it
    // is, and escape it once more, only as an attribute value.
    const href = safeMarkdownUrl(target.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))
    // A link is a way out to the web or to mail; a script scheme is not a link, so the label
    // stays as words rather than becoming a control that runs something.
    if (!href) return label
    return `<a class="text-indigo-600 underline" href="${href.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" target="_blank" rel="noopener">${label}</a>`
  })

  const out: string[] = []
  let inUl = false
  let inOl = false
  const closeLists = () => {
    if (inUl) { out.push('</ul>'); inUl = false }
    if (inOl) { out.push('</ol>'); inOl = false }
  }

  for (const line of text.split('\n')) {
    const placeholder = /^@@CB(\d+)@@$/.exec(line)
    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    const ul = /^[-*]\s+(.*)$/.exec(line)
    const ol = /^\d+\.\s+(.*)$/.exec(line)

    if (placeholder) {
      closeLists()
      out.push(blocks[Number(placeholder[1])])
    } else if (heading) {
      closeLists()
      const lvl = heading[1].length
      out.push(`<h${lvl} class="mt-2 font-semibold text-slate-800">${heading[2]}</h${lvl}>`)
    } else if (ul) {
      if (!inUl) { closeLists(); out.push('<ul class="list-disc pl-4">'); inUl = true }
      out.push(`<li>${ul[1]}</li>`)
    } else if (ol) {
      if (!inOl) { closeLists(); out.push('<ol class="list-decimal pl-4">'); inOl = true }
      out.push(`<li>${ol[1]}</li>`)
    } else if (line.trim() === '') {
      closeLists()
    } else {
      closeLists()
      out.push(`<p class="mt-1">${line}</p>`)
    }
  }
  closeLists()
  return out.join('\n')
}
