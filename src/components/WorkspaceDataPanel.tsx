import { useRef, useState } from 'react'
import { Database, Download, Upload } from 'lucide-react'
import { ImportBoardButton } from './ImportBoardButton'
import { useMay } from '@/lib/permissions'
import { readWorkspaceFile } from '@/domain/workspace'
import { downloadWorkspace } from '@/lib/exportWorkspace'
import { formatBytes, requestPersistence, useStorageStatus } from '@/lib/storage'
import { cn } from '@/lib/utils'
import { PERSIST_VERSION, useStore } from '@/store'

/**
 * The workspace as a file, and what the browser promises to keep.
 *
 * It lives in Workspace settings because it is about the workspace itself rather than about its
 * work: an export is a copy of everything, an import replaces everything, and the storage figures
 * are the browser's answer about whether either is safe. The board workspace is for browsing
 * boards.
 *
 * An import is not a merge: the file carries the whole workspace, so the confirmation says that
 * before anything is replaced.
 */
export function WorkspaceDataPanel() {
  const importWorkspace = useStore((s) => s.importWorkspace)
  const askConfirm = useStore((s) => s.askConfirm)
  const may = useMay()
  const canImport = may('workspace.import')
  const canCreateBoard = may('board.create')
  const storageUsage = useStorageStatus((s) => s.usage)
  const storageQuota = useStorageStatus((s) => s.quota)
  const storagePersisted = useStorageStatus((s) => s.persisted)
  const [importError, setImportError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const onImportFile = async (file: File | undefined) => {
    if (!file) return
    let json: unknown
    try {
      json = JSON.parse(await file.text())
    } catch {
      setImportError('That file is not valid JSON.')
      return
    }
    const read = readWorkspaceFile(json, PERSIST_VERSION)
    if (!read.ok || !read.state) {
      setImportError(read.error ?? 'That file is not a Kanban Toolkit workspace.')
      return
    }
    setImportError(null)
    const boards = read.state.boards as { name: string; archived?: boolean }[]
    const items = (read.state.items as unknown[]).length
    askConfirm({
      title: `Import “${file.name}”?`,
      body: `It replaces this workspace: ${boards.length} board${boards.length === 1 ? '' : 's'}, ${items} work item${items === 1 ? '' : 's'}. Export first if you want to keep the current one.`,
      confirmLabel: 'Import',
      danger: true,
      onConfirm: () => importWorkspace(read.state!, read.version!),
    })
  }

  const persistenceText =
    storagePersisted === true
      ? 'Kept'
      : storagePersisted === false
        ? 'May evict'
        : 'Not requested'
  const persistenceTone =
    storagePersisted === true
      ? 'bg-home-cell-success text-emerald-800'
      : storagePersisted === false
        ? 'bg-home-cell-waiting text-amber-900'
        : 'bg-slate-50 text-slate-700'

  return (
    <section data-workspace-data className="rounded-xl border border-slate-200 bg-surface p-4 shadow-sm">
      <header className="flex items-center gap-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600">
          <Database size={12} />
        </span>
        <h2 className="text-body font-semibold text-slate-900">Workspace data</h2>
      </header>
      <p className="mt-1 text-meta text-slate-600">
        Export downloads every board, card and initiative as a JSON file; importing one replaces this
        workspace with what the file carries.
      </p>

      {/* What the browser says about the space, and whether it has promised to keep it.
          A browser that will not promise may evict the workspace after a quiet week. */}
      <div data-storage-figures className="mt-3 grid grid-cols-3 gap-2">
        <div className="min-w-0 rounded-md bg-slate-50 px-2 py-1.5" title={`Storage used: ${formatBytes(storageUsage)}`}>
          <div className="truncate text-micro font-semibold uppercase tracking-wide text-slate-600">Storage used</div>
          <div className="font-mono text-meta font-semibold tabular-nums text-slate-800">{formatBytes(storageUsage)}</div>
        </div>
        <div className="min-w-0 rounded-md bg-slate-50 px-2 py-1.5" title={storageQuota !== null ? `Quota: ${formatBytes(storageQuota)}` : 'Quota unknown'}>
          <div className="truncate text-micro font-semibold uppercase tracking-wide text-slate-600">Quota</div>
          <div className="font-mono text-meta font-semibold tabular-nums text-slate-800">
            {storageQuota !== null ? formatBytes(storageQuota) : '—'}
          </div>
        </div>
        <div className={cn('min-w-0 rounded-md px-2 py-1.5', persistenceTone)}>
          <div className="truncate text-micro font-semibold uppercase tracking-wide">Persistence</div>
          <div className="text-meta font-semibold">{persistenceText}</div>
        </div>
      </div>

      {storagePersisted === false && (
        <button
          onClick={() => void requestPersistence(true)}
          className="tap mt-2 rounded-md border border-slate-300 px-1.5 py-0.5 text-micro font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
          title="Ask the browser to keep this workspace instead of evicting it under pressure"
        >
          Ask the browser to keep it
        </button>
      )}
      {importError && <p className="mt-1 text-meta font-medium text-rose-600">{importError}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        {canCreateBoard && <ImportBoardButton />}
        <button
          onClick={() => downloadWorkspace()}
          className="tap flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
          title="Download the whole workspace as JSON"
        >
          <Download size={13} /> Export
        </button>
        {canImport && (
          <>
            <button
              onClick={() => fileRef.current?.click()}
              className="tap flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
              title="Import a workspace file. It replaces everything here."
            >
              <Upload size={13} /> Import…
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                void onImportFile(e.target.files?.[0])
                // Reading the same file again must fire again.
                e.target.value = ''
              }}
            />
          </>
        )}
      </div>
    </section>
  )
}
