import { describe, expect, it } from 'vitest'
import { periodProgress } from '@/domain/periods'
import type { Period } from '@/domain/types'
import { PERIOD_PHASE_LABEL, periodTimeReading } from './periodStatus'

const q4: Period = { id: 'p-q4', name: 'FY26 Q4', start: '2026-10-01', end: '2026-12-31' }

describe('period time readings', () => {
  it('names the time left in an active period with its day count', () => {
    const at = (utc: number) => periodTimeReading(periodProgress(q4, utc))
    expect(at(Date.UTC(2026, 11, 26))).toEqual({ headline: '5 days left', detail: 'Day 87 of 92' })
    expect(at(Date.UTC(2026, 11, 30))).toEqual({ headline: '1 day left', detail: 'Day 91 of 92' })
    expect(at(Date.UTC(2026, 11, 31))).toEqual({ headline: 'Ends today', detail: 'Day 92 of 92' })
  })

  it('names an upcoming window, a past window and an unset window', () => {
    expect(periodTimeReading(periodProgress(q4, Date.UTC(2026, 8, 20)))).toEqual({
      headline: 'Starts in 11 days',
      detail: '92 days long',
    })
    expect(periodTimeReading(periodProgress(q4, Date.UTC(2027, 0, 5)))).toEqual({
      headline: 'Ended 5 days ago',
      detail: '92 days long',
    })
    expect(periodTimeReading(periodProgress({ id: 'p', name: 'Undated' }, Date.UTC(2026, 9, 15)))).toEqual({
      headline: 'No window set',
    })
  })

  it('speaks only from the end that exists', () => {
    const fromStart: Period = { id: 'p-start', name: 'From', start: '2026-10-01' }
    expect(periodTimeReading(periodProgress(fromStart, Date.UTC(2026, 9, 15)))).toEqual({ headline: 'Day 15' })
    const toEnd: Period = { id: 'p-end', name: 'To', end: '2026-10-20' }
    expect(periodTimeReading(periodProgress(toEnd, Date.UTC(2026, 9, 15)))).toEqual({ headline: '5 days left' })
  })

  it('labels each temporal state in words', () => {
    expect(PERIOD_PHASE_LABEL).toEqual({ past: 'Past', active: 'Active', upcoming: 'Upcoming', undated: 'No window' })
  })
})
