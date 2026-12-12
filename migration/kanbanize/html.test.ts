import { describe, expect, it } from 'vitest'
import { htmlToMarkdown, htmlToText } from './html.ts'

describe('htmlToMarkdown', () => {
  it('turns headings, lists, links and emphasis into Markdown', () => {
    const html =
      '<h2>Plan</h2><ul><li>One</li><li>Two <strong>bold</strong> and <em>soft</em></li></ul>' +
      '<ol><li>First</li><li>Second</li></ol><p>See <a href="https://example.invalid/x">the page</a> or <code>npm test</code>.</p>'
    expect(htmlToMarkdown(html)).toBe(
      ['## Plan', '', '- One', '- Two **bold** and *soft*', '', '1. First', '2. Second', '', 'See [the page](https://example.invalid/x) or `npm test`.'].join('\n'),
    )
  })

  it('keeps nested list items as lines of their own and writes code blocks fenced', () => {
    expect(htmlToMarkdown('<ul><li>Outer<ul><li>Inner</li></ul></li><li>Next</li></ul>')).toBe('- Outer\n- Inner\n- Next')
    expect(htmlToMarkdown('<pre><code>a = 1\nb = 2</code></pre>')).toBe('```\na = 1\nb = 2\n```')
  })

  it('keeps table cells as text and check boxes as [x] and [ ]', () => {
    const table =
      '<figure class="table"><table><tbody><tr><th>Size</th><th>Copies</th></tr><tr><td>A5</td><td></td><td><p>200</p></td></tr>' +
      '<tr><td>&nbsp;</td><td></td></tr></tbody></table></figure>'
    expect(htmlToMarkdown(table)).toBe('Size | Copies\nA5 | 200')

    const todo =
      '<ul class="todo-list"><li><label class="todo-list__label"><input type="checkbox" checked="checked" disabled="disabled">' +
      '<span class="todo-list__label__description">Done</span></label></li>' +
      '<li><label class="todo-list__label"><input type="checkbox" disabled="disabled"><span class="todo-list__label__description">Open</span></label></li></ul>'
    expect(htmlToMarkdown(todo)).toBe('- [x] Done\n- [ ] Open')
  })

  it('writes a relative image as [Bild: name] and drops a remote one', () => {
    expect(htmlToMarkdown('<p>Look <img src="/inlineImages/2026/plan%20a.png?x=1" alt="A"> here</p>')).toBe('Look [Bild: plan a.png] here')
    expect(htmlToMarkdown('<p>Hi<img src="https://tracker.invalid/p.gif"><img src="//cdn.invalid/logo.png"><img src="data:image/gif;base64,AAAA"></p>')).toBe('Hi')
  })

  it('turns oembed into a link to its url', () => {
    expect(htmlToMarkdown('<figure class="media"><oembed url="https://video.invalid/watch?v=1&amp;t=2"></oembed></figure>')).toBe(
      '[https://video.invalid/watch?v=1&t=2](https://video.invalid/watch?v=1&t=2)',
    )
  })

  it('keeps mail, phone and web links and reduces a relative link to its text', () => {
    expect(htmlToMarkdown('<p><a href="mailto:a@example.invalid">a@example.invalid</a> <a href="http://example.invalid">old</a></p>')).toBe(
      '[a@example.invalid](mailto:a@example.invalid) [old](http://example.invalid)',
    )
    expect(htmlToMarkdown('<p><a href="/files/x.pdf">the file</a> and <a href="#top">top</a></p>')).toBe('the file and top')
    expect(htmlToMarkdown('<p><a href="https://example.invalid/a (b)">odd</a></p>')).toBe('[odd](https://example.invalid/a%20%28b%29)')
  })

  it('turns a phone link into text that keeps the number', () => {
    expect(htmlToMarkdown('<p><a href="tel:+4912345">call</a></p>')).toBe('call (+4912345)')
    expect(htmlToMarkdown('<p><a href="tel:+49 123-45">+49 123 45</a></p>')).toBe('+49 123 45')
    expect(htmlToMarkdown('<p><a href="tel:0815">0815</a></p>')).toBe('0815')
    expect(htmlToMarkdown('<p><a href="tel:">call</a></p>')).toBe('call')
  })

  it('keeps an image from reading as a link, and escapes an oembed address', () => {
    expect(htmlToMarkdown('<p><img src="/a/b.png">(see above)</p>')).toBe('[Bild: b.png] (see above)')
    expect(htmlToMarkdown('<oembed url="https://v.invalid/?a=1&amp;b=&quot;x&quot;&lt;"></oembed>')).toBe(
      '[https://v.invalid/?a=1&b="x"<](https://v.invalid/?a=1&b="x"<)',
    )
  })

  it('drops underline and strike-through but keeps the text; quotes and rules become paragraphs', () => {
    expect(htmlToMarkdown('<p><u>under</u> <s>struck</s> <b>bold</b> <i>it</i></p>')).toBe('under struck **bold** *it*')
    expect(htmlToMarkdown('<p>Before</p><blockquote><p>Quoted</p></blockquote><hr><p>After</p>')).toBe('Before\n\nQuoted\n\nAfter')
  })

  it('turns &nbsp; into a space, collapses blank runs and does not escape', () => {
    expect(htmlToMarkdown('<p>c&#160;d&#xa0;e&nbsp;</p>')).toBe('c d e')
    expect(htmlToMarkdown('<p>a&nbsp;b</p><p>&nbsp;</p><p></p><p><br></p><p>snake_case * 2</p>')).toBe('a b\n\nsnake_case * 2')
  })

  it('leaves out styles and meta tags of pasted mail', () => {
    expect(htmlToMarkdown('<meta charset="utf-8"><style>p{color:red}</style><p class="MsoNormal">Text</p>')).toBe('Text')
  })

  it('gives nothing for empty input', () => {
    expect(htmlToMarkdown('')).toBe('')
  })
})

describe('htmlToText', () => {
  it('strips tags for plain text', () => {
    expect(htmlToText('<p>A&amp;B<br>C</p>')).toBe('A&B\nC')
  })

  it('decodes entities, ends paragraphs with a line break and trims', () => {
    expect(htmlToText('  <p>One &lt;1&gt; &quot;q&quot; &#233;&nbsp;x</p><p><strong>Two</strong></p> ')).toBe('One <1> "q" é x\nTwo')
    expect(htmlToText('plain text')).toBe('plain text')
    expect(htmlToText('')).toBe('')
  })
})
