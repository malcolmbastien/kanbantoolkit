import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StageProgressBar } from './StageProgressBar'
import { STAGE_STACK } from '@/lib/colors'

describe('stage progress bars', () => {
  it('shares the Delivery column and Cumulative Flow palette for the delivery stages', () => {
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
  })
})
