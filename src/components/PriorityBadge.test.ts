import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PRIORITY_META, PRIORITY_ORDER, PriorityBadge } from './PriorityBadge'

const draw = (props: Parameters<typeof PriorityBadge>[0]) => renderToStaticMarkup(createElement(PriorityBadge, props))

describe('priority marks', () => {
  it('renders nothing for an unprioritised card', () => {
    expect(draw({ priority: undefined })).toBe('')
  })

  it('draws the default card mark larger, heavier and in the strong tone', () => {
    const html = draw({ priority: 'high' })
    expect(html).toContain('width="16"')
    expect(html).toContain('height="16"')
    expect(html).toContain('stroke-width="2.75"')
    expect(html).toContain('text-amber-700')
    expect(html).toContain('aria-label="Priority: High"')
    expect(html).toContain('title="Priority: high"')
  })

  it('keeps the heavy stroke at the Mini size', () => {
    const html = draw({ priority: 'urgent', size: 14 })
    expect(html).toContain('width="14"')
    expect(html).toContain('height="14"')
    expect(html).toContain('stroke-width="2.75"')
    expect(html).toContain('text-rose-700')
  })

  it('gives every priority its stronger 700-step tone', () => {
    for (const priority of PRIORITY_ORDER) {
      expect(PRIORITY_META[priority].dot).toMatch(/^text-(rose|amber|sky|slate)-700$/)
      expect(draw({ priority })).toContain(PRIORITY_META[priority].dot)
    }
  })
})
