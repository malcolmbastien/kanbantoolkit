import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StageProgressBar } from './StageProgressBar'
import { STAGE_STACK } from '@/lib/colors'

describe('stage progress bars', () => {
  it('shares the Cumulative Flow palette for all four stages', () => {
    const html = renderToStaticMarkup(
      createElement(StageProgressBar, {
        counts: { total: 4, backlog: 1, notStarted: 1, inProgress: 1, done: 1 },
      }),
    )
    for (const stage of ['done', 'inProgress', 'notStarted', 'backlog'] as const) {
      expect(html).toContain(`data-stage-segment="${stage}"`)
      expect(html).toContain(`background-color:${STAGE_STACK[stage]}`)
    }
  })
})
