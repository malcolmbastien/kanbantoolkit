import { describe, expect, it } from 'vitest'
import { loadRememberedCsvColumns, rememberCsvColumn } from './csvMemory'

function memory() {
  const store = new Map<string, string>()
  return {
    store,
    storage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
    },
  }
}

describe('remembering CSV column corrections', () => {
  it('stores a normalised header to field mapping and forgets an unmapped header', () => {
    const { storage } = memory()
    expect(loadRememberedCsvColumns(storage)).toEqual({})

    rememberCsvColumn('Mystery_Box', 'type', storage)
    expect(loadRememberedCsvColumns(storage)).toEqual({ 'mystery box': 'type' })
    rememberCsvColumn('Mystery Box', undefined, storage)
    expect(loadRememberedCsvColumns(storage)).toEqual({})
  })

  it('ignores corrupt storage and unknown fields', () => {
    const { storage } = memory()
    storage.setItem('kanbantoolkit-csv-columns-v1', '{"Mystery Box":"not a field"}')
    expect(loadRememberedCsvColumns(storage)).toEqual({})
    storage.setItem('kanbantoolkit-csv-columns-v1', 'not json')
    expect(loadRememberedCsvColumns(storage)).toEqual({})
  })
})
