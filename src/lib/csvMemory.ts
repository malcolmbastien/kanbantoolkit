import { CSV_COLUMN_FIELDS, normalizeCsvHeader, type CsvColumnField } from '../domain/import'

/**
 * A small browser memory for CSV column corrections.
 *
 * Common headers are guessed by the domain; if a team has to correct one, the same header should
 * mean the same thing next time. The memory is per browser and keyed by the normalised header, so
 * it never stores a file or a card — only "this column name is this field" for the person who
 * corrected it.
 */

const KEY = 'kanbantoolkit-csv-columns-v1'

export type RememberedCsvColumns = Partial<Record<string, CsvColumnField>>

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function defaultStorage(): StorageLike | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

const validField = (value: unknown): value is CsvColumnField =>
  typeof value === 'string' && (CSV_COLUMN_FIELDS as readonly string[]).includes(value)

export function loadRememberedCsvColumns(storage: StorageLike | undefined = defaultStorage()): RememberedCsvColumns {
  try {
    const raw = storage?.getItem(KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const remembered: RememberedCsvColumns = {}
    for (const [header, field] of Object.entries(parsed as Record<string, unknown>)) {
      const key = normalizeCsvHeader(header)
      if (key && validField(field)) remembered[key] = field
    }
    return remembered
  } catch {
    return {}
  }
}

/** Remember one header's correction, or forget it when the column is unmapped. */
export function rememberCsvColumn(
  header: string,
  field: CsvColumnField | undefined,
  storage: StorageLike | undefined = defaultStorage(),
): RememberedCsvColumns {
  const remembered = loadRememberedCsvColumns(storage)
  const key = normalizeCsvHeader(header)
  if (key) {
    if (field) remembered[key] = field
    else delete remembered[key]
  }
  try {
    storage?.setItem(KEY, JSON.stringify(remembered))
  } catch {
    // Storage can be full or disabled; the current import still uses the in-memory correction.
  }
  return remembered
}
