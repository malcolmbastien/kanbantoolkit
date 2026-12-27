import { describe, expect, it } from 'vitest'
import { splitKeyResultTitle } from './keyResultDisplay'

describe('key result display', () => {
  it('splits a trailing percentage or point target from the statement', () => {
    expect(splitKeyResultTitle('Signup completion 85%')).toEqual({ statement: 'Signup completion', target: '85%' })
    expect(splitKeyResultTitle('Cost per tenant −25%')).toEqual({ statement: 'Cost per tenant', target: '-25%' })
    expect(splitKeyResultTitle('Activation rate +10pp')).toEqual({ statement: 'Activation rate', target: '+10pp' })
    expect(splitKeyResultTitle('Infra spend / ARR < 8%')).toEqual({
      statement: 'Infra spend / ARR',
      target: '< 8%',
    })
  })

  it('keeps a statement whole when it has no trailing target', () => {
    expect(splitKeyResultTitle('Improve retention')).toEqual({ statement: 'Improve retention' })
    expect(splitKeyResultTitle('Grow revenue in 2027')).toEqual({ statement: 'Grow revenue in 2027' })
    expect(splitKeyResultTitle('85%')).toEqual({ statement: '85%' })
  })
})
