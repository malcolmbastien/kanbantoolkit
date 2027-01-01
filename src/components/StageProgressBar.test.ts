import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StageProgressBar } from './StageProgressBar'
import { STAGE_STACK } from '@/lib/colors'

describe('stage progress bars', () => {
  it('shares the unified stage palette for the delivery stages', () => {
    const html = renderToStaticMarkup(
      createElement(StageProgressBar, {
        counts: { total: 4, committed: 1, inProgress: 1, done: 2 },
      }),
    )
    for (const stage of ['done', 'inProgress', 'committed'] as const) {
      expect(html).toContain(`data-stage-segment="${stage}"`)
      expect(html).toContain(`background-color:${STAGE_STACK[stage]}`)
    }
    // The neutral track carries the chart-furniture token, not a stage colour.
    expect(html).toContain('bg-chart-track')
    // Segment widths glide to their new share on a progress change.
    expect(html).toContain('motion-progress-seg')
  })

  it('can draw one separated dash per item, grouped in stage order', () => {
    const html = renderToStaticMarkup(
      createElement(StageProgressBar, {
        counts: { total: 5, committed: 2, inProgress: 2, done: 1 },
        discrete: true,
      }),
    )
    expect(html).toContain('data-stage-progress-discrete')
    expect(html).not.toContain('bg-chart-track')
    expect(html.match(/data-stage-segment=/g)).toHaveLength(5)
    expect(html.match(/data-stage-segment="done"/g)).toHaveLength(1)
    expect(html.match(/data-stage-segment="inProgress"/g)).toHaveLength(2)
    expect(html.match(/data-stage-segment="committed"/g)).toHaveLength(2)
    expect(html).toContain('aria-label="1 of 5 items done — 1 done, 2 in progress, 2 committed"')
  })
})
