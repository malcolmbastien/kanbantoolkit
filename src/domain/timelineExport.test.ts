import { describe, expect, it } from 'vitest'
import { timelineCsv, timelineExportHeaders } from './timelineExport'

describe('timeline CSV export', () => {
  it('exports the chosen label columns and escapes cells', () => {
    const columns = ['dates', 'board', 'owner'] as const
    expect(timelineExportHeaders(columns)).toEqual(['Title', 'Target start', 'Target end', 'Due', 'Board', 'Owners'])
    const csv = timelineCsv(
      [
        {
          title: 'Plan, phase "one"',
          targetStartDate: '2026-11-02',
          targetEndDate: '2026-11-10',
          dueDate: '2026-11-09',
          boardName: 'Atlas',
          owners: 'Maya Blake; Diego Santos',
        },
      ],
      columns,
    )
    expect(csv).toBe(
      'Title,Target start,Target end,Due,Board,Owners\r\n' +
        '"Plan, phase ""one""",2026-11-02,2026-11-10,2026-11-09,Atlas,Maya Blake; Diego Santos\r\n',
    )
  })

  it('omits unchecked columns and leaves gaps for absent values', () => {
    const csv = timelineCsv([{ title: 'Quiet', status: 'Backlog' }], ['status', 'progress'])
    expect(csv).toBe('Title,Status,Progress %\r\nQuiet,Backlog,\r\n')
  })
})
