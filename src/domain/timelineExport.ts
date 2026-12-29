import { TIMELINE_COLUMNS, type TimelineColumn } from './timelineViewConfig'

/** One visible timeline row flattened for a read-only CSV export. */
export interface TimelineExportRow {
  title: string
  boardName?: string
  typeName?: string
  status?: string
  owners?: string
  targetStartDate?: string
  targetEndDate?: string
  dueDate?: string
  progress?: number
}

const cell = (value: string | number | undefined): string => {
  const text = value === undefined ? '' : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function timelineExportHeaders(columns: readonly TimelineColumn[]): string[] {
  const headers = ['Title']
  for (const column of TIMELINE_COLUMNS) {
    if (!columns.includes(column)) continue
    if (column === 'dates') headers.push('Target start', 'Target end', 'Due')
    else if (column === 'board') headers.push('Board')
    else if (column === 'type') headers.push('Type / category')
    else if (column === 'status') headers.push('Status')
    else if (column === 'owner') headers.push('Owners')
    else if (column === 'progress') headers.push('Progress %')
  }
  return headers
}

export function timelineCsv(rows: readonly TimelineExportRow[], columns: readonly TimelineColumn[]): string {
  const lines = [timelineExportHeaders(columns).map(cell).join(',')]
  for (const row of rows) {
    const values: Array<string | number | undefined> = [row.title]
    for (const column of TIMELINE_COLUMNS) {
      if (!columns.includes(column)) continue
      if (column === 'dates') values.push(row.targetStartDate, row.targetEndDate, row.dueDate)
      else if (column === 'board') values.push(row.boardName)
      else if (column === 'type') values.push(row.typeName)
      else if (column === 'status') values.push(row.status)
      else if (column === 'owner') values.push(row.owners)
      else if (column === 'progress') values.push(row.progress)
    }
    lines.push(values.map(cell).join(','))
  }
  return `${lines.join('\r\n')}\r\n`
}
