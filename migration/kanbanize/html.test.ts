import { describe, expect, it } from 'vitest'
import { convertToMarkdown, convertToText, htmlToMarkdown, htmlToText } from './html.ts'
import { editorRoundTrip } from './roundtrip.ts'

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
    expect(htmlToMarkdown(table)).toBe('Size | Copies\n\nA5 | 200')

    const todo =
      '<ul class="todo-list"><li><label class="todo-list__label"><input type="checkbox" checked="checked" disabled="disabled">' +
      '<span class="todo-list__label__description">Done</span></label></li>' +
      '<li><label class="todo-list__label"><input type="checkbox" disabled="disabled"><span class="todo-list__label__description">Open</span></label></li></ul>'
    expect(htmlToMarkdown(todo)).toBe('- [x] Done\n- [ ] Open')
  })

  it('writes a relative image as [Image: name] and drops a remote one', () => {
    expect(htmlToMarkdown('<p>Look <img src="/inlineImages/2026/plan%20a.png?x=1" alt="A"> here</p>')).toBe('Look [Image: plan a.png] here')
    expect(htmlToMarkdown('<p>Hi<img src="https://tracker.invalid/p.gif"><img src="//cdn.invalid/logo.png"><img src="data:image/gif;base64,AAAA"></p>')).toBe('Hi')
  })

  it('turns oembed into a link to its url', () => {
    expect(htmlToMarkdown('<figure class="media"><oembed url="https://video.invalid/watch?v=1&amp;t=2"></oembed></figure>')).toBe(
      '[https://video.invalid/watch?v=1&t=2](https://video.invalid/watch?v=1&t=2)',
    )
  })

  it('keeps mail, phone and web links and reduces a relative link to its text', () => {
    expect(htmlToMarkdown('<p><a href="mailto:a@example.invalid">a@example.invalid</a> <a href="http://example.invalid">old</a></p>')).toBe(
      '[a@example.invalid](mailto:a@example.invalid) [old](http://example.invalid/)',
    )
    expect(htmlToMarkdown('<p><a href="/files/x.pdf">the file</a> and <a href="#top">top</a></p>')).toBe('the file (/files/x.pdf) and top (#top)')
    expect(htmlToMarkdown('<p><a href="https://example.invalid/a (b)">odd</a></p>')).toBe('[odd](https://example.invalid/a%20%28b%29)')
  })

  it('turns a phone link into text that keeps the number', () => {
    expect(htmlToMarkdown('<p><a href="tel:+4912345">call</a></p>')).toBe('call (+4912345)')
    expect(htmlToMarkdown('<p><a href="tel:+49 123-45">+49 123 45</a></p>')).toBe('+49 123 45')
    expect(htmlToMarkdown('<p><a href="tel:0815">0815</a></p>')).toBe('0815')
    expect(htmlToMarkdown('<p><a href="tel:">call</a></p>')).toBe('call')
  })

  it('keeps an image from reading as a link, and escapes an oembed address', () => {
    expect(htmlToMarkdown('<p><img src="/a/b.png">(see above)</p>')).toBe('[Image: b.png] (see above)')
    expect(htmlToMarkdown('<oembed url="https://v.invalid/?a=1&amp;b=&quot;x&quot;&lt;"></oembed>')).toBe(
      '[https://v.invalid/?a=1&b="x"<](https://v.invalid/?a=1&b=%22x%22%3C)',
    )
  })

  it('drops underline and strike-through but keeps the text; quotes and rules become paragraphs', () => {
    expect(htmlToMarkdown('<p><u>under</u> <s>struck</s> <b>bold</b> <i>it</i></p>')).toBe('under struck **bold** *it*')
    expect(htmlToMarkdown('<p>Before</p><blockquote><p>Quoted</p></blockquote><hr><p>After</p>')).toBe('Before\n\nQuoted\n\nAfter')
  })

  it('turns &nbsp; into a space, collapses blank runs and does not escape (a star is another character)', () => {
    expect(htmlToMarkdown('<p>c&#160;d&#xa0;e&nbsp;</p>')).toBe('c d e')
    expect(htmlToMarkdown('<p>a&nbsp;b</p><p>&nbsp;</p><p></p><p><br></p><p>snake_case * 2</p>')).toBe('a b\n\nsnake_case \u2217 2')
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

  it('keeps a link address behind its label, and only the label when it shows the address already', () => {
    expect(htmlToText('<p>Siehe <a href="https://example.invalid/doc?id=7">hier</a>.</p>')).toBe('Siehe hier (https://example.invalid/doc?id=7).')
    expect(htmlToText('<a href="https://example.invalid/a">https://example.invalid/a</a>')).toBe('https://example.invalid/a')
    expect(htmlToText('<a href="https://example.invalid/a"></a>')).toBe('https://example.invalid/a')
    expect(htmlToText('<a href="/files/x.pdf">file</a> <a>no address</a>')).toBe('file (/files/x.pdf) no address')
    expect(htmlToText('<a href="https://example.invalid/?a=1&amp;b=2">both</a>')).toBe('both (https://example.invalid/?a=1&b=2)')
  })

  it('keeps the number of a phone link and the address of a mail link readable', () => {
    expect(htmlToText('<a href="tel:+49%20123%2045">Ruf an</a>')).toBe('Ruf an (+49 123 45)')
    expect(htmlToText('<a href="tel:+49 123 45">+49 123 45</a>')).toBe('+49 123 45')
    expect(htmlToText('<a href="mailto:anna@example.invalid">Anna</a>')).toBe('Anna (anna@example.invalid)')
    expect(htmlToText('<a href="mailto:anna@example.invalid">anna@example.invalid</a>')).toBe('anna@example.invalid')
    expect(htmlToText('<a href="mailto:anna@example.invalid?subject=Hi"></a>')).toBe('anna@example.invalid?subject=Hi')
  })

  it('writes an image as [Image: name] and counts one it cannot name', () => {
    expect(convertToText('<p>Foto: <img src="/inlineImages/abc/photo%20a.png?v=1"></p>')).toEqual({ text: 'Foto: [Image: photo a.png]', droppedImages: 0 })
    expect(convertToText('<p>Logo <img src="https://cdn.invalid/icons/logo.png"></p>')).toEqual({ text: 'Logo [Image: logo.png]', droppedImages: 0 })
    expect(convertToText('<p>Hi <img src="data:image/png;base64,AAAA"><img src="/"><img></p>')).toEqual({ text: 'Hi', droppedImages: 3 })
  })

  it('keeps text with a literal < and >', () => {
    expect(htmlToText('<p>Preis < 5 und > 3</p>')).toBe('Preis < 5 und > 3')
    expect(htmlToText('<p>5<6 and 7>6, <= or >=</p>')).toBe('5<6 and 7>6, <= or >=')
  })

  it('keeps the state of a to-do list in front of each point', () => {
    const todo =
      '<ul class="todo-list"><li><label class="todo-list__label"><input type="checkbox" checked="checked" disabled="disabled">' +
      '<span class="todo-list__label__description">Done</span></label></li>' +
      '<li><label class="todo-list__label"><input type="checkbox" disabled="disabled"><span class="todo-list__label__description">Open</span></label></li></ul>'
    expect(htmlToText(todo)).toBe('[x] Done\n[ ] Open')
  })

  it('leaves out styles and scripts, and counts nothing for them', () => {
    expect(convertToText('<style>p{color:red}</style><script>x()</script><p>Text</p>')).toEqual({ text: 'Text', droppedImages: 0 })
  })
})

describe('images in a description', () => {
  it('counts an image that is not written as [Image: name]', () => {
    const dropped = (html: string) => convertToMarkdown(html).droppedImages
    expect(dropped('<p>Look <img src="/inlineImages/a.png"> here</p>')).toBe(false)
    expect(dropped('<p>Hi<img src="https://tracker.invalid/p.gif"></p>')).toBe(true)
    expect(dropped('<p>Hi<img src="//cdn.invalid/logo.png"></p>')).toBe(true)
    expect(dropped('<p>Hi<img src="data:image/gif;base64,AAAA"></p>')).toBe(true)
    expect(dropped('<p>Hi<img src="/"></p>')).toBe(true)
    // A link that holds only a remote image keeps its alternative text or its address, not the image.
    expect(dropped('<p><a href="https://social.invalid/"><img src="https://cdn.invalid/a.png" alt="Net"></a></p>')).toBe(true)
    expect(dropped('<p><a href="https://social.invalid/"><img src="/a/b.png"></a></p>')).toBe(false)
    expect(dropped('<p>no image</p>')).toBe(false)
  })
})

describe('htmlToMarkdown and the editor', () => {
  const fixedPoint = (html: string, expected?: string) => {
    const markdown = htmlToMarkdown(html)
    expect(editorRoundTrip(markdown), html).toBe(markdown)
    if (expected !== undefined) expect(markdown, html).toBe(expected)
    return markdown
  }

  it('writes a line break in a paragraph as a paragraph of its own', () => {
    fixedPoint('<p>x<br>y</p>', 'x\n\ny')
    fixedPoint('<p><strong>T:</strong><br>y</p>', '**T:**\n\ny')
    fixedPoint('<p>a<br><br>b</p>', 'a\n\nb')
  })

  it('replaces a literal star by U+2217 and keeps every word and space', () => {
    const markdown = fixedPoint('<p>(a-b * c * d * e)</p>', '(a-b \u2217 c \u2217 d \u2217 e)')
    expect(markdown).not.toContain('*')
    fixedPoint('<p>5 * 3</p><p>*x*</p>', '5 \u2217 3\n\n\u2217x\u2217')
    // The stars the converter writes itself stay markup.
    fixedPoint('<p><strong>a * b</strong> and <em>c</em></p>', '**a \u2217 b** and *c*')
    fixedPoint('<p><code>a*b*c</code></p>', '`a\u2217b\u2217c`')
    fixedPoint('<p><a href="https://x.example/a*b*">l*i</a></p>', '[l\u2217i](https://x.example/a%2Ab%2A)')
    fixedPoint('<pre><code>a*b*c\n</code></pre>', '```\na*b*c\n```')
  })

  it('keeps lists, headings, code, links and phone text as they are', () => {
    fixedPoint('<ul><li>a</li><li>b</li></ul>', '- a\n- b')
    fixedPoint('<ol start="3"><li>a</li><li>b</li></ol>', '1. a\n2. b')
    fixedPoint('<h2>Plan</h2><p>text</p>', '## Plan\n\ntext')
    fixedPoint('<h5>Deep</h5>', '### Deep')
    fixedPoint('<pre><code>one\n\n  two\n</code></pre>', '```\none\n\n  two\n```')
    fixedPoint('<p>See <a href="http://example.invalid">the page</a> and <a href="https://example.invalid/x?a=1">more</a>.</p>')
    fixedPoint('<p><a href="mailto:a@example.invalid">mail</a> <a href="tel:+4912345">call</a></p>')
    fixedPoint('<p><a href="https://example.invalid/a (b)">odd</a></p>')
  })

  it('separates paragraphs from lists and lists from each other', () => {
    fixedPoint('<p>before</p><ul><li>a</li></ul>', 'before\n\n- a')
    fixedPoint('<ul><li>a</li></ul><p>after</p>', '- a\n\nafter')
    fixedPoint('<ul><li>a</li></ul><ol><li>b</li></ol>', '- a\n\n1. b')
    fixedPoint('<ul><li>Outer<ul><li>Inner</li></ul></li><li>Next</li></ul>', '- Outer\n- Inner\n- Next')
    fixedPoint('<ol><li>One<ul><li>Sub</li></ul></li></ol>', '1.\u2060 One\n\n- Sub')
    fixedPoint('<ul><li>a<br>b</li><li>c</li></ul>', '- a b\n- c')
    fixedPoint('<ol><li>a<br>b</li><li>c</li></ol>', '1. a b\n2. c')
    fixedPoint('<p><strong>a</strong><strong>b</strong> <em>c</em><em>d</em> <code>e</code><code>f</code></p>', '**ab** *cd* `ef`')
    fixedPoint('<ul><li></li><li>x</li></ul>', '- x')
    fixedPoint('<ul class="todo-list"><li><label><input type="checkbox" checked="checked"><span>Done</span></label></li></ul>', '- [x] Done')
  })

  it('keeps a line that looks like a list or a heading a paragraph', () => {
    for (const line of ['# not a heading', '- not a list', '1. not a list', '## deep', '* star']) {
      const markdown = fixedPoint(`<p>${line}</p>`)
      expect(markdown.replace(/[\u2060\u2217]/g, (c) => (c === '\u2217' ? '*' : '')), line).toBe(line)
    }
    fixedPoint('<p>first</p><p>- second</p>')
    fixedPoint('<p>x<br>- y</p>')
  })

  it('trims and collapses blanks the editor would', () => {
    fixedPoint('<p>  lead  and   trail  </p>', 'lead and trail')
    fixedPoint('<p>a&nbsp;&nbsp;b&#160;c</p>', 'a b c')
    fixedPoint('<p>a\tb</p>', 'a b')
    fixedPoint('<p>&nbsp;</p><p>x</p><p></p><p>y</p>', 'x\n\ny')
    fixedPoint('<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>', 'a | b\n\nc | d')
    fixedPoint('<p>a <b>b</b><br> c <i>d</i></p>')
    fixedPoint('<p><strong>a<br>b</strong></p>')
  })

  it('writes an ampersand in an address as it is', () => {
    fixedPoint('<p><a href="https://a.invalid/?a=1&amp;b=2">x</a></p>', '[x](https://a.invalid/?a=1&b=2)')
    fixedPoint('<figure class="media"><oembed url="https://v.invalid/watch?v=1&amp;t=2"></oembed></figure>', '[https://v.invalid/watch?v=1&t=2](https://v.invalid/watch?v=1&t=2)')
  })

  it('replaces stars in an image name and in a phone number', () => {
    fixedPoint('<p><img src="/a/b*c.png"> text <img src="/a/d*e.png"></p>', '[Image: b\u2217c.png] text [Image: d\u2217e.png]')
    fixedPoint('<p>x <a href="tel:*21#">(*21#)</a> y <a href="tel:*31#">call</a></p>', 'x (\u221721#) y call (\u221731#)')
  })

  it('makes one bold of nested and neighbouring bold', () => {
    fixedPoint('<p>Bitte <strong id="mention-1"><span><strong>@</strong></span></strong><strong id="mention-2"><span><strong>M Beispiel</strong></span></strong> fragen</p>', 'Bitte **@M Beispiel** fragen')
    fixedPoint('<p><strong>Firma</strong><span style="color:red"><strong>Name</strong></span><strong> | Angebot</strong></p>', '**FirmaName | Angebot**')
    fixedPoint('<p><strong>a</strong> <strong>b</strong></p>', '**a b**')
    fixedPoint('<p><em>a</em><i>b</i> <em>c</em></p>', '*ab c*')
    fixedPoint('<p><b><strong>x</strong></b></p>', '**x**')
    fixedPoint('<p>a<strong> x </strong>b</p>', 'a **x** b')
    fixedPoint('<p>a<strong></strong>b <em> </em>c</p>', 'ab c')
  })

  it('keeps bold in italic and the other way round a fixed point', () => {
    fixedPoint('<p><em><strong>x</strong></em></p>', '***x***')
    fixedPoint('<p><strong><em>x</em></strong></p>', '***x***')
    fixedPoint('<p><em>it <strong>b</strong> more</em></p>', '*it* ***b*** *more*')
    fixedPoint('<p><strong>bold <em>it</em> more</strong></p>', '**bold** ***it*** **more**')
    fixedPoint('<p><strong>a<br>b</strong></p>', '**a**\n\n**b**')
  })

  it('puts marks inside a link and drops what the editor cannot keep together', () => {
    fixedPoint('<p><strong><a href="https://a.invalid/">x</a></strong></p>', '[**x**](https://a.invalid/)')
    fixedPoint('<p><em>see <a href="https://a.invalid/">x</a></em></p>')
    fixedPoint('<p><a href="https://a.invalid/"><code>c</code></a></p>', '[c](https://a.invalid/)')
    fixedPoint('<p><strong><code>c</code></strong></p>', '`c`')
  })

  it('leaves out a link without text and joins neighbouring links to one target', () => {
    fixedPoint('<p><a href="https://b.invalid">Seite</a><a href="https://b.invalid"></a></p>', '[Seite](https://b.invalid/)')
    fixedPoint('<p><a href="https://b.invalid"> </a>text</p>', 'text')
    fixedPoint('<p><a href="https://b.invalid">a</a><a href="https://b.invalid">b</a> <a href="https://b.invalid">c</a></p>', '[ab](https://b.invalid/) [c](https://b.invalid/)')
    fixedPoint('<p><a href="https://b.invalid">a</a><a href="https://c.invalid">b</a></p>', '[a](https://b.invalid/)[b](https://c.invalid/)')
  })

  it('keeps a link that holds only an image, with the alternative text as its label', () => {
    fixedPoint('<p><a id="x" href="https://social.invalid/seite?v=1&amp;utm_source=mail" target="_blank"><img border="0" src="https://cdn.invalid/icons/a.png" width="32" alt="Examplenet"></a></p>', '[Examplenet](https://social.invalid/seite?v=1&utm_source=mail)')
    fixedPoint('<p><a href="https://x.invalid/"><img src="/i/logo.png"></a></p>', '[Image: logo.png](https://x.invalid/)')
    fixedPoint('<p><a href="https://x.invalid/"><img src="https://cdn.invalid/a.png"></a></p>', '[https://x.invalid/](https://x.invalid/)')
    fixedPoint('<p>a<a href="https://x.invalid/"></a><a href="https://y.invalid/"><img alt=" "></a>b</p>')
    fixedPoint('<p>a<a href="https://x.invalid/"></a>b</p>', 'ab')
  })

  it('writes an address the Toolkit does not link behind its text', () => {
    fixedPoint('<p><a href="x-webdoc://ABC-123">Dokument</a></p>', 'Dokument (x-webdoc://ABC-123)')
    fixedPoint('<p><a href="https://[name.invalid]/">name.invalid</a></p>', 'name.invalid (https://[name.invalid]/)')
    fixedPoint('<p><a href="www.beispiel.invalid/seite">Seite</a></p>', '[Seite](https://www.beispiel.invalid/seite)')
    fixedPoint('<p><a href="x-webdoc://A">x-webdoc://A</a> <a href="/x">x</a> <a href="#y">y</a></p>', 'x-webdoc://A x (/x) y (#y)')
    fixedPoint('<p><a href="x-doc://a*b*">D</a> <a href="x-doc://a(b)">E</a> <a href="seite.html">F</a></p>', 'D (x-doc://a\u2217b\u2217) E (x-doc://a(b)) F (seite.html)')
    fixedPoint('<p><a href="x-doc://q"></a><a href="x-doc://r"><img src="/i/p.png"></a></p>', 'Image: p.png (x-doc://r)')
  })

  it('keeps a list item with a line break one line, and the list one list', () => {
    fixedPoint('<ol><li><p><strong>Titel eins</strong><br>Erklärung eins.</p></li><li><p><strong>Titel zwei</strong><br>Erklärung zwei.</p></li></ol>', '1. **Titel eins** Erklärung eins.\n2. **Titel zwei** Erklärung zwei.')
    fixedPoint('<ul><li>Text<br><code>code</code></li><li>x</li></ul>', '- Text `code`\n- x')
    fixedPoint('<ul class="todo-list"><li><label><input type="checkbox"><span>a<br>b</span></label></li><li><label><input type="checkbox" checked="checked"><span>c</span></label></li></ul>', '- [ ] a b\n- [x] c')
    fixedPoint('<ul><li>a<br>b<ul><li>c</li></ul></li><li>d</li></ul>', '- a b\n- c\n- d')
    fixedPoint('<ol><li>a</li><li></li><li><p>b</p><p>c</p></li><li>d</li></ol>', '1. a\n2. b c\n3. d')
  })

  it('keeps the numbers of a numbered list whose items hold a sublist', () => {
    const J = '\u2060'
    fixedPoint(
      '<ol><li><strong>Erstens</strong>:<ul><li>Punkt a</li><li>Punkt b</li></ul></li><li><strong>Zweitens</strong>:<ul><li>Punkt c</li></ul></li><li><strong>Drittens</strong>:<ul><li>Punkt d</li></ul></li></ol>',
      `1.${J} **Erstens**:\n\n- Punkt a\n- Punkt b\n\n2.${J} **Zweitens**:\n\n- Punkt c\n\n3.${J} **Drittens**:\n\n- Punkt d`,
    )
    // one item with a sublist is enough; an empty item takes no number
    fixedPoint('<ol><li>a</li><li></li><li>b<ul><li>c</li></ul></li></ol>', `1.${J} a\n\n2.${J} b\n\n- c`)
    // a numbered list without a sublist stays a list
    fixedPoint('<ol><li>a</li><li>b</li></ol>', '1. a\n2. b')
    // a numbered sublist in a bullet list follows the rule for itself
    fixedPoint('<ul><li>x<ol><li>a</li><li>b</li></ol></li></ul>', '- x\n\n1. a\n2. b')
    fixedPoint('<ul><li>x<ol><li>a<ul><li>c</li></ul></li><li>b</li></ol></li></ul>', `- x\n\n1.${J} a\n\n- c\n\n2.${J} b`)
  })

  it('keeps text behind the sublist it follows', () => {
    fixedPoint(
      '<ul class="todo-list"><li><label class="todo-list__label"><input type="checkbox" disabled="disabled"><span class="todo-list__label__description">Block A oder Block B</span></label><ul class="todo-list"><li><label class="todo-list__label"><input type="checkbox" disabled="disabled"><span class="todo-list__label__description">Unterpunkt eins</span></label></li></ul> und Nachsatz</li></ul>',
      '- [ ] Block A oder Block B\n- [ ] Unterpunkt eins\n\nund Nachsatz',
    )
    fixedPoint('<ul><li>a<br>b<ul><li>c</li></ul>d<br>e</li><li>f</li></ul>', '- a b\n- c\n\nd e\n\n- f')
    fixedPoint('<ol><li>a<ul><li>c</li></ul>d</li></ol>', '1.\u2060 a\n\n- c\n\nd')
  })

  it('treats a literal [text](address) the way the Toolkit reads it', () => {
    fixedPoint('<p>siehe [Seite](https://b.invalid)[](https://b.invalid) und mehr</p>', 'siehe [Seite](https://b.invalid/)[](https://b.invalid) und mehr')
    fixedPoint('<p>x [a](javascript:alert(1)) y [b](ftp://z.invalid/f) z</p>', 'x [a]\u2060(javascript:alert(1)) y [b]\u2060(ftp://z.invalid/f) z')
    fixedPoint('<p>[a b](https://q.invalid/a*b)</p>', '[a b](https://q.invalid/a%E2%88%97b)')
    fixedPoint('<p><a href="https://real.invalid/">real</a>[](https://b.invalid)</p>', '[real](https://real.invalid/)[](https://b.invalid)')
  })
})
