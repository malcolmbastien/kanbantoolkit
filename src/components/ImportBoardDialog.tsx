import { useMemo, useRef, useState } from 'react'
import { FileUp, Upload, X } from 'lucide-react'
import { cardTypes, NONE_TYPE_ID } from '@/domain/board'
import {
  guessCsvColumns,
  inferStage,
  parseImport,
  parsePlainCsv,
  planImport,
  readCsv,
  type CsvColumns,
  type CsvTable,
  type ImportMapping,
  type ImportSource,
  type ParsedImport,
} from '@/domain/import'
import { StagePicker } from './StagePicker'
import { loadRememberedCsvColumns, rememberCsvColumn, type RememberedCsvColumns } from '@/lib/csvMemory'
import { useDialogFocus } from '@/lib/useDialogFocus'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import type { Stage } from '@/domain/types'

const FIELD =
  'tap rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta text-slate-800 outline-none focus:ring-2 focus:ring-indigo-300'
const BUTTON =
  'tap rounded-md border border-slate-200 px-2.5 py-1 text-meta font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40'
/** A browser import this size is already generous for a team's first board. */
const MAX_CSV_BYTES = 5_000_000
const CSV_FIELDS: Array<{ key: keyof CsvColumns; label: string; required?: boolean }> = [
  { key: 'title', label: 'Title', required: true },
  { key: 'status', label: 'Status or list' },
  { key: 'key', label: 'ID or key' },
  { key: 'description', label: 'Description' },
  { key: 'type', label: 'Type' },
  { key: 'assignee', label: 'Assignee' },
  { key: 'labels', label: 'Labels or tags' },
  { key: 'created', label: 'Created' },
  { key: 'resolved', label: 'Resolved or done' },
  { key: 'due', label: 'Due date' },
  { key: 'parent', label: 'Parent' },
  { key: 'archived', label: 'Archived' },
]

/** Standard third-party trademark boilerplate for the import sources the dialog names. */
const IMPORT_TRADEMARKS: Record<ImportSource, string | undefined> = {
  trello:
    'Trello is a trademark of Atlassian US, Inc. Kanban Toolkit is not affiliated with, associated with, authorized by, endorsed by, or sponsored by Atlassian.',
  jira: 'Jira is a trademark of Atlassian US, Inc. Kanban Toolkit is not affiliated with, associated with, authorized by, endorsed by, or sponsored by Atlassian.',
  csv: undefined,
}

/**
 * A guided import from Trello or Jira.
 *
 * The file is parsed into a neutral description, then the one thing the source cannot answer is
 * asked: which of our four stages each source list means, which of our types each source type is,
 * and who each source person is. The preview is the plan the store will create — nothing is written
 * until Import, and Cancel leaves the workspace exactly as it was.
 */
export function ImportBoardDialog({ onClose }: { onClose: () => void }) {
  const users = useStore((s) => s.users)
  const issueTypes = useStore((s) => s.issueTypes)
  const importBoard = useStore((s) => s.importBoard)
  const selectBoard = useStore((s) => s.selectBoard)
  const dialogRef = useRef<HTMLDivElement>(null)
  useDialogFocus(dialogRef, onClose)

  const [source, setSource] = useState<ImportSource>('trello')
  const [parsed, setParsed] = useState<ParsedImport | undefined>()
  const [mapping, setMapping] = useState<ImportMapping>({ listStages: {} })
  const [boardName, setBoardName] = useState('')
  const [includeArchived, setIncludeArchived] = useState(false)
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [csvTable, setCsvTable] = useState<CsvTable | undefined>()
  const [csvColumns, setCsvColumns] = useState<CsvColumns>({})
  const [csvText, setCsvText] = useState('')
  const [rememberedColumns, setRememberedColumns] = useState<RememberedCsvColumns>(() => loadRememberedCsvColumns())
  const fileRef = useRef<HTMLInputElement>(null)

  const types = cardTypes(issueTypes)
  // An imported card has no type of ours until somebody says so. "None" is that answer — the
  // built-in label for "no type" — rather than the first real card type, which would assert that
  // every Trello card is a Story.
  const defaultTypeId = types.find((type) => type.name === 'None')?.id ?? NONE_TYPE_ID
  const typeNames = parsed ? [...new Set(parsed.cards.map((card) => card.typeName).filter((name): name is string => Boolean(name)))] : []
  const trademarkNotice = IMPORT_TRADEMARKS[source]

  const applyParsed = (next: ParsedImport, name = next.boardName, preserve = true) => {
    const nextTypeNames = [...new Set(next.cards.map((card) => card.typeName).filter((name): name is string => Boolean(name)))]
    setParsed(next)
    setBoardName(name)
    setError(undefined)
    setMapping((current) => {
      const old = preserve ? current : { listStages: {} }
      return {
        listStages: Object.fromEntries(next.lists.map((list) => [list.key, old.listStages[list.key] ?? inferStage(list.name)])),
        types: Object.fromEntries(
          nextTypeNames.map((name) => [
            name,
            old.types?.[name] ?? types.find((type) => type.name.toLowerCase() === name.toLowerCase())?.id ?? defaultTypeId,
          ]),
        ),
        people: Object.fromEntries(
          next.people.map((person) => {
            const chosen = old.people?.[person.key]
            return [
              person.key,
              chosen !== undefined
                ? chosen
                : users.find((user) => user.name.toLowerCase() === person.name.toLowerCase())?.id ?? null,
            ]
          }),
        ),
      }
    })
  }

  const read = async (file: File | undefined) => {
    if (!file) return
    setError(undefined)
    setFileName(file.name)
    try {
      const text = await file.text()
      if (source === 'csv') {
        if (file.size > MAX_CSV_BYTES) throw new Error('That file is larger than 5 MB; choose a smaller CSV.')
        const table = readCsv(text)
        const columns = guessCsvColumns(table.headers, rememberedColumns)
        setCsvTable(table)
        setCsvText(text)
        setCsvColumns(columns)
        const name = file.name.replace(/\.[^.]+$/, '') || 'CSV import'
        if (columns.title === undefined) {
          setParsed(undefined)
          setBoardName(name)
          return
        }
        applyParsed(parsePlainCsv(text, columns), name, false)
        return
      }
      const next = parseImport(text, source)
      setCsvTable(undefined)
      setCsvText('')
      setCsvColumns({})
      applyParsed(next, next.boardName, false)
    } catch (reason) {
      setParsed(undefined)
      setError(reason instanceof Error ? reason.message : 'That file could not be read.')
    }
  }

  const setCsvColumn = (field: keyof CsvColumns, value: string) => {
    const index = value === '' ? undefined : Number(value)
    const previous = csvColumns[field]
    const next = { ...csvColumns, [field]: index }
    setCsvColumns(next)
    if (csvTable) {
      // A correction is remembered by header, so the next spreadsheet with the same heading is
      // already mapped. Moving a field off a header forgets its old meaning unless another field
      // still uses it.
      if (previous !== undefined && previous !== index) {
        const oldHeader = csvTable.headers[previous]
        const stillUsed = CSV_FIELDS.some((entry) => entry.key !== field && next[entry.key] === previous)
        if (oldHeader && !stillUsed) setRememberedColumns(rememberCsvColumn(oldHeader, undefined))
      }
      if (index !== undefined) {
        const header = csvTable.headers[index]
        if (header) setRememberedColumns(rememberCsvColumn(header, field))
      }
    }
    if (!csvText) return
    try {
      applyParsed(parsePlainCsv(csvText, next), boardName, true)
    } catch (reason) {
      setParsed(undefined)
      setError(reason instanceof Error ? reason.message : 'That column could not be read.')
    }
  }

  const plan = useMemo(() => {
    if (!parsed) return undefined
    try {
      return planImport(parsed, mapping, {
        types,
        users,
        defaultTypeId,
        includeArchived,
        boardName,
      })
    } catch {
      return undefined
    }
  }, [parsed, mapping, types, users, defaultTypeId, includeArchived, boardName])

  const setListStage = (key: string, stage: Stage) =>
    setMapping((current) => ({ ...current, listStages: { ...current.listStages, [key]: stage } }))
  const setType = (name: string, id: string) =>
    setMapping((current) => ({ ...current, types: { ...current.types, [name]: id } }))
  const setPerson = (key: string, id: string) =>
    setMapping((current) => ({ ...current, people: { ...current.people, [key]: id || null } }))

  const importNow = () => {
    if (!plan) return
    const id = importBoard(plan)
    selectBoard(id)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-scrim/50 p-4" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        data-import-board-dialog
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-board-title"
        onMouseDown={(event) => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-300 bg-surface shadow-2xl"
      >
        <header className="flex items-start gap-3 border-b border-slate-200 px-5 py-4">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <FileUp size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="import-board-title" className="text-body font-semibold text-slate-900">
              Import a board
            </h2>
            <p className="mt-0.5 text-meta text-slate-600">
              Bring a Trello board export, a Jira CSV or a plain CSV in as one board.
            </p>
          </div>
          <button onClick={onClose} aria-label="Close import" title="Close" className="tap shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
            <X size={16} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-micro font-semibold uppercase tracking-wide text-slate-500">
              Source
              <select
                value={source}
                onChange={(event) => {
                  setSource(event.target.value as ImportSource)
                  setParsed(undefined)
                  setFileName('')
                  setError(undefined)
                  setCsvTable(undefined)
                  setCsvText('')
                  setCsvColumns({})
                }}
                className={cn(FIELD, 'mt-1 block w-40')}
                aria-label="Import source"
              >
                <option value="trello">Trello (JSON)</option>
                <option value="jira">Jira (CSV)</option>
                <option value="csv">Plain CSV</option>
              </select>
            </label>
            <label className="text-micro font-semibold uppercase tracking-wide text-slate-500">
              File
              <span className="mt-1 flex items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept={
                    source === 'trello'
                      ? '.json,application/json'
                      : source === 'csv'
                        ? '.csv,.tsv,.txt,text/csv,text/tab-separated-values'
                        : '.csv,text/csv'
                  }
                  aria-label="Import file"
                  onChange={(event) => {
                    void read(event.target.files?.[0])
                    event.target.value = ''
                  }}
                  className="hidden"
                />
                <button className={BUTTON} onClick={() => fileRef.current?.click()}>
                  <Upload size={11} className="mr-1 inline" /> Choose {source === 'trello' ? 'JSON' : 'CSV'}
                </button>
                <span className="max-w-[18rem] truncate text-meta text-slate-500">{fileName || 'No file chosen'}</span>
              </span>
            </label>
            {parsed && (
              <label className="ml-auto text-micro font-semibold uppercase tracking-wide text-slate-500">
                Board name
                <input value={boardName} onChange={(event) => setBoardName(event.target.value)} aria-label="Imported board name" className={cn(FIELD, 'mt-1 block w-56')} />
              </label>
            )}
          </div>

          {error && <p className="mt-3 rounded-md bg-rose-50 px-2 py-1 text-meta text-rose-800">{error}</p>}

          {source === 'csv' && csvTable && (
            <section data-csv-columns className="mt-4 rounded-lg border border-slate-200 p-3">
              <h3 className="text-micro font-bold uppercase tracking-wide text-slate-500">Columns</h3>
              <p className="mt-1 text-micro text-slate-600">
                Say what each column means. Only the title is required; leave a column out and it is not imported.
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {CSV_FIELDS.map((field) => (
                  <label key={field.key} className="min-w-0 text-micro font-medium text-slate-700">
                    <span className="flex items-center gap-1">
                      {field.label}
                      {field.required && <span className="text-rose-700">required</span>}
                    </span>
                    <select
                      value={csvColumns[field.key] === undefined ? '' : String(csvColumns[field.key])}
                      onChange={(event) => setCsvColumn(field.key, event.target.value)}
                      aria-label={`CSV column for ${field.label}`}
                      className={cn(FIELD, 'mt-0.5 block w-full')}
                    >
                      <option value="">{field.required ? 'Choose a column' : 'Not imported'}</option>
                      {csvTable.headers.map((header, index) => (
                        <option key={index} value={index}>
                          {header || `Column ${index + 1}`}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              {csvColumns.title === undefined && (
                <p className="mt-2 text-micro text-amber-800">Choose a title column before importing.</p>
              )}
            </section>
          )}

          {parsed && (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <section className="rounded-lg border border-slate-200 p-3">
                  <h3 className="text-micro font-bold uppercase tracking-wide text-slate-500">Lists → stages</h3>
                  <div className="mt-1 space-y-1.5">
                    {parsed.lists.map((list) => (
                      <label key={list.key} className="flex items-center gap-2 text-meta text-slate-700">
                        <span className="min-w-0 flex-1 truncate">{list.name}</span>
                        <StagePicker
                          value={mapping.listStages[list.key] ?? inferStage(list.name)}
                          onChange={(stage) => setListStage(list.key, stage)}
                          label={`Stage for ${list.name}`}
                        />
                      </label>
                    ))}
                  </div>
                </section>

                <section className="rounded-lg border border-slate-200 p-3">
                  <h3 className="text-micro font-bold uppercase tracking-wide text-slate-500">People</h3>
                  {parsed.people.length === 0 ? (
                    <p className="mt-1 text-meta text-slate-500">No people named in this file.</p>
                  ) : (
                    <>
                      <p className="mt-1 text-micro text-slate-600">
                        Only people already in this workspace can be chosen. Anyone left as <span className="font-semibold">None</span> is
                        imported without an assignee.
                      </p>
                      <div className="mt-1 space-y-1.5">
                        {parsed.people.map((person) => (
                          <label key={person.key} className="flex items-center gap-2 text-meta text-slate-700">
                            <span className="min-w-0 flex-1 truncate">{person.name}</span>
                            <select
                              value={mapping.people?.[person.key] ?? ''}
                              onChange={(event) => setPerson(person.key, event.target.value)}
                              className={FIELD}
                              aria-label={`Person for ${person.name}`}
                            >
                              <option value="">None</option>
                              {users.map((user) => (
                                <option key={user.id} value={user.id}>
                                  {user.name}
                                </option>
                              ))}
                            </select>
                          </label>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              </div>

              {typeNames.length > 0 && (
                <section className="mt-3 rounded-lg border border-slate-200 p-3">
                  <h3 className="text-micro font-bold uppercase tracking-wide text-slate-500">Types</h3>
                  <p className="mt-1 text-micro text-slate-600">
                    A source type that is not one of these becomes <span className="font-semibold">None</span>.
                  </p>
                  <div className="mt-1 grid gap-1.5 sm:grid-cols-2">
                    {typeNames.map((name) => (
                      <label key={name} className="flex items-center gap-2 text-meta text-slate-700">
                        <span className="min-w-0 flex-1 truncate">{name}</span>
                        <select
                          value={mapping.types?.[name] ?? defaultTypeId}
                          onChange={(event) => setType(name, event.target.value)}
                          className={FIELD}
                          aria-label={`Type for ${name}`}
                        >
                          {types.map((type) => (
                            <option key={type.id} value={type.id}>
                              {type.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                </section>
              )}

              <label className="mt-3 flex items-center gap-2 text-meta text-slate-700">
                <input type="checkbox" checked={includeArchived} onChange={(event) => setIncludeArchived(event.target.checked)} />
                Include archived cards
              </label>

              <div data-import-preview className="mt-3 rounded-lg bg-slate-50 p-3 text-meta text-slate-700">
                <p>
                  <span className="font-semibold">{plan?.cards.length ?? 0}</span> card{(plan?.cards.length ?? 0) === 1 ? '' : 's'} in{' '}
                  <span className="font-semibold">{parsed.lists.length}</span> source list{parsed.lists.length === 1 ? '' : 's'}, on one board
                  with four stages. Nothing is written until <span className="font-semibold">Import board</span>.
                </p>
                {plan && plan.cards.length > 0 && (
                  <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-surface">
                    <table data-import-preview-cards className="w-full min-w-[32rem] border-collapse text-left text-micro">
                      <thead className="border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="px-2 py-1.5 font-semibold">Card</th>
                          <th className="px-2 py-1.5 font-semibold">Stage</th>
                          <th className="px-2 py-1.5 font-semibold">Type</th>
                          <th className="px-2 py-1.5 font-semibold">People</th>
                          <th className="px-2 py-1.5 font-semibold">Tags</th>
                          <th className="px-2 py-1.5 font-semibold">Due</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plan.cards.slice(0, 5).map((entry) => {
                          const lane = plan.lanes.find((candidate) => candidate.key === entry.laneKey)
                          const parent = lane?.parentKey
                            ? plan.lanes.find((candidate) => candidate.key === lane.parentKey)
                            : undefined
                          const laneLabel = parent ? `${parent.name} · ${lane?.name}` : (lane?.name ?? entry.laneKey)
                          const typeLabel = types.find((type) => type.id === entry.typeId)?.name ?? 'None'
                          const names = entry.assigneeIds
                            .map((id) => users.find((user) => user.id === id)?.name)
                            .filter((name): name is string => Boolean(name))
                          return (
                            <tr key={entry.key} data-import-preview-card={entry.key} className="border-b border-slate-100 last:border-0">
                              <td className="max-w-[14rem] truncate px-2 py-1.5 font-medium text-slate-800" title={entry.title}>
                                {entry.title}
                                {entry.archived && <span className="ml-1 text-slate-500">(archived)</span>}
                              </td>
                              <td className="px-2 py-1.5 text-slate-600">{laneLabel}</td>
                              <td className="px-2 py-1.5 text-slate-600">{typeLabel}</td>
                              <td className="max-w-[10rem] truncate px-2 py-1.5 text-slate-600" title={names.join(', ')}>
                                {names.join(', ') || '—'}
                              </td>
                              <td className="max-w-[10rem] truncate px-2 py-1.5 text-slate-600" title={entry.tagKeys.join(', ')}>
                                {entry.tagKeys.join(', ') || '—'}
                              </td>
                              <td className="px-2 py-1.5 tabular-nums text-slate-600">{entry.dueDate ?? '—'}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                    {plan.cards.length > 5 && (
                      <p className="border-t border-slate-100 px-2 py-1.5 text-micro text-slate-500">
                        Showing the first 5 of {plan.cards.length} cards.
                      </p>
                    )}
                  </div>
                )}
                {plan && plan.warnings.length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-micro text-amber-800">
                    {plan.warnings.slice(0, 8).map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                    {plan.warnings.length > 8 && <li>and {plan.warnings.length - 8} more…</li>}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>

        <footer className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          {trademarkNotice && (
            <p data-trademark-notice className="min-w-0 flex-1 text-micro leading-snug text-slate-500">
              {trademarkNotice}
            </p>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button className={BUTTON} onClick={onClose}>
              Cancel
            </button>
            <button
              disabled={!plan || (plan.cards.length === 0 && parsed?.cards.length === 0)}
              onClick={importNow}
              className="tap rounded-md bg-solid-indigo-600 px-3 py-1 text-meta font-semibold text-white transition hover:bg-solid-indigo-500 disabled:opacity-40"
            >
              Import board
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
