import { useEffect, useState, type KeyboardEvent } from 'react'
import { History, LayoutGrid, Settings } from 'lucide-react'
import { PeoplePanel } from './PeoplePanel'
import { MembersPanel } from './MembersPanel'
import { InvitationsPanel } from './InvitationsPanel'
import { WorkspacePanel } from './WorkspacePanel'
import { ScimPanel } from './ScimPanel'
import { AuditPanel } from './AuditPanel'
import { DangerPanel } from './DangerPanel'
import { WorkspaceDataPanel } from './WorkspaceDataPanel'
import { WebhooksPanel } from './WebhooksPanel'
import { BackupsPanel } from './BackupsPanel'
import { HealthPanel } from './HealthPanel'
import { WorkspaceShell, WorkspaceTitle } from './WorkspaceShell'
import { useAuth } from '@/lib/auth'
import { listSnapshots, readSnapshot, writeSnapshot, type SnapshotMeta } from '@/lib/snapshots'
import { PERSIST_VERSION, persistedSlice, useStore } from '@/store'
import { isInitiativeItem } from '@/domain/board'
import { effectiveStage, isDiscoveryStage } from '@/domain/lanes'
import { cn } from '@/lib/utils'

/**
 * Workspace settings: the workspace without a board in front of it.
 *
 * It answers a different question from every other screen — not "what is the work doing" but "who
 * is here, what may they do, and what would happen if this went away" — which is why each of those
 * questions has a tab rather than a column of panels on one page.
 *
 * The tabs are the authority's: an instance administrator sees the deployment's doors, a workspace
 * administrator sees this team's people and its end, and somebody using the browser-only demo sees
 * the copies it keeps of itself. A tab that would only be able to say "not for you" is not drawn.
 */
type TabId = 'workspace' | 'people' | 'invitations' | 'audit' | 'webhooks' | 'backups' | 'health' | 'directory' | 'snapshots' | 'data' | 'danger'

export function AdminView() {
  // The People section exists only where there is somebody to administer: a session, and the
  // instance administrator's role. Without a server the rest of this screen is exactly as it was.
  const signedIn = useAuth((s) => Boolean(s.user))
  const admin = useAuth((s) => s.user?.instanceRole === 'admin')
  // The workspace's own administration is a different door: its administrators see it whether or
  // not they run the instance.
  const workspaceAdmin = useAuth((s) => s.user?.role === 'admin' || s.user?.instanceRole === 'admin')

  const tabs: Array<{ id: TabId; label: string }> = signedIn
    ? [
        ...(workspaceAdmin ? [{ id: 'workspace' as const, label: 'Workspace' }] : []),
        ...(workspaceAdmin ? [{ id: 'people' as const, label: 'People' }] : []),
        ...(admin ? [{ id: 'invitations' as const, label: 'Invitations' }] : []),
        ...(workspaceAdmin ? [{ id: 'audit' as const, label: 'Audit log' }] : []),
        ...(workspaceAdmin ? [{ id: 'webhooks' as const, label: 'Webhooks' }] : []),
        ...(admin ? [{ id: 'backups' as const, label: 'Backups' }] : []),
        ...(admin ? [{ id: 'health' as const, label: 'Health' }] : []),
        ...(admin ? [{ id: 'directory' as const, label: 'Directory' }] : []),
        { id: 'snapshots', label: 'Snapshots' },
        { id: 'data', label: 'Workspace data' },
        ...(workspaceAdmin ? [{ id: 'danger' as const, label: 'Danger' }] : []),
      ]
    : [
        { id: 'snapshots', label: 'Snapshots' },
        { id: 'data', label: 'Workspace data' },
      ]

  const [tab, setTab] = useState<TabId>('workspace')
  const active = tabs.some((entry) => entry.id === tab) ? tab : (tabs[0]?.id ?? 'snapshots')

  /** Left and right walk the tabs, the way every other tab list in the app does. */
  function move(event: KeyboardEvent<HTMLElement>, index: number) {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
    setTab(tabs[next].id)
    document.getElementById(`admin-tab-${tabs[next].id}`)?.focus()
  }

  return (
    <WorkspaceShell active="settings">
      <div className="mx-auto w-full max-w-[1160px] p-4">
        <WorkspaceTitle kind="settings" icon={<Settings size={15} />}>
          Workspace settings
        </WorkspaceTitle>
        <p className="ml-9 mt-0.5 text-meta text-slate-600">Manage this workspace, its people and its data.</p>

        <nav
          role="tablist"
          aria-label="Workspace settings sections"
          className="mt-3 flex flex-wrap gap-4 border-b border-slate-300 phone:flex-nowrap phone:overflow-x-auto phone:overflow-y-hidden"
        >
          {tabs.map((entry, index) => (
            <button
              key={entry.id}
              id={`admin-tab-${entry.id}`}
              role="tab"
              aria-selected={active === entry.id}
              aria-controls={`admin-panel-${entry.id}`}
              tabIndex={active === entry.id ? 0 : -1}
              onClick={() => setTab(entry.id)}
              onKeyDown={(event) => move(event, index)}
              className={cn(
                'tap -mb-px shrink-0 whitespace-nowrap border-b-2 px-1 pb-2 text-meta font-medium',
                active === entry.id
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900',
              )}
            >
              {entry.label}
            </button>
          ))}
        </nav>

        <div
          id={`admin-panel-${active}`}
          role="tabpanel"
          aria-labelledby={`admin-tab-${active}`}
          tabIndex={0}
          className="min-h-0 flex-1 pt-4 outline-none"
        >
          {active === 'workspace' && <WorkspaceOverview />}
          {active === 'people' && (admin ? <PeoplePanel /> : <MembersPanel />)}
          {active === 'invitations' && <InvitationsPanel />}
          {active === 'audit' && <AuditPanel />}
          {active === 'webhooks' && <WebhooksPanel />}
          {active === 'backups' && <BackupsPanel />}
          {active === 'health' && <HealthPanel onOpenTab={setTab} />}
          {active === 'directory' && <ScimPanel />}
          {active === 'snapshots' && <SnapshotsPanel />}
          {active === 'data' && <WorkspaceDataPanel />}
          {active === 'danger' && <DangerPanel />}
        </div>
      </div>
    </WorkspaceShell>
  )
}

/** The Workspace tab: its identity, its file and its copies, with the facts beside them. */
function WorkspaceOverview() {
  return (
    <div data-workspace-overview className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <WorkspacePanel />
        <WorkspaceDataPanel />
      </div>
      <div className="space-y-4">
        <WorkspaceAtAGlance />
        <RecentSnapshotsPanel />
      </div>
    </div>
  )
}

/** Factual counts over the workspace, read from the same store the home and boards read. */
function WorkspaceAtAGlance() {
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const issueTypes = useStore((s) => s.issueTypes)
  const users = useStore((s) => s.users)

  const discoveryItems = new Set(
    placements
      .filter((placement) => isDiscoveryStage(effectiveStage(lanes, placement.laneId)))
      .map((placement) => placement.itemId),
  )
  const activeItems = items.filter((item) => !item.archived)
  const initiatives = activeItems.filter((item) => isInitiativeItem(item, issueTypes)).length
  const cards = activeItems.filter((item) => !isInitiativeItem(item, issueTypes) && !discoveryItems.has(item.id)).length
  const activeBoards = boards.filter((board) => !board.archived).length
  const cells = [
    { key: 'boards', label: 'Boards', value: activeBoards },
    { key: 'cards', label: 'Cards', value: cards },
    { key: 'initiatives', label: 'Initiatives', value: initiatives },
    { key: 'people', label: 'People', value: users.length },
  ]

  return (
    <section data-workspace-glance className="rounded-xl border border-slate-200 bg-surface p-4 shadow-sm">
      <header className="flex items-center gap-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600">
          <LayoutGrid size={12} />
        </span>
        <h2 className="text-body font-semibold text-slate-800">At a glance</h2>
      </header>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {cells.map((cell) => (
          <div
            key={cell.key}
            data-workspace-glance-stat={cell.key}
            className="min-w-0 rounded-md bg-slate-50 px-2 py-1.5"
            title={`${cell.label}: ${cell.value}`}
          >
            <div className="truncate text-micro font-semibold uppercase tracking-wide text-slate-600">{cell.label}</div>
            <div className="font-mono text-title font-semibold leading-5 tabular-nums text-slate-800">{cell.value}</div>
          </div>
        ))}
      </div>
      <p className="mt-2 border-t border-slate-100 pt-2 text-micro text-slate-600">Across every category and label.</p>
    </section>
  )
}

function useSnapshotRing() {
  const importWorkspace = useStore((s) => s.importWorkspace)
  const askConfirm = useStore((s) => s.askConfirm)
  const [snapshots, setSnapshots] = useState<SnapshotMeta[]>([])
  const [snapshotError, setSnapshotError] = useState<string | null>(null)

  useEffect(() => {
    void listSnapshots().then(setSnapshots)
  }, [])

  const restoreSnapshot = async (meta: SnapshotMeta) => {
    const snap = await readSnapshot(meta.id)
    if (!snap) {
      setSnapshotError('That snapshot cannot be read. Nothing was changed.')
      return
    }
    setSnapshotError(null)
    askConfirm({
      title: `Restore the workspace from ${new Date(snap.at).toLocaleString()}?`,
      body: 'This replaces the workspace. A snapshot of the current state is taken first.',
      confirmLabel: 'Restore',
      danger: true,
      onConfirm: () => {
        // The undo point: taken from the workspace as it stands, before the copy replaces it.
        void writeSnapshot(persistedSlice(useStore.getState()), PERSIST_VERSION)
        importWorkspace(snap.state, snap.version)
        void listSnapshots().then(setSnapshots)
      },
    })
  }

  return { snapshots, snapshotError, restoreSnapshot }
}

/** The three newest copies, for the overview beside the workspace facts. */
function RecentSnapshotsPanel() {
  const { snapshots, snapshotError, restoreSnapshot } = useSnapshotRing()
  const recent = snapshots.slice(0, 3)
  return (
    <section data-recent-snapshots className="rounded-xl border border-slate-200 bg-surface p-4 shadow-sm">
      <header className="flex items-center gap-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600">
          <History size={12} />
        </span>
        <h2 className="text-body font-semibold text-slate-800">Recent snapshots</h2>
        <span className="ml-auto rounded-full bg-slate-100 px-1.5 py-px font-mono text-micro font-semibold tabular-nums text-slate-600">
          {snapshots.length}
        </span>
      </header>
      <p className="mt-1 text-micro text-slate-600">
        A copy is kept every minute while you work — the last 20, in this browser.
      </p>
      {snapshotError && <p className="mt-1 text-meta font-medium text-rose-600">{snapshotError}</p>}
      {recent.length === 0 ? (
        <p className="mt-2 text-meta text-slate-600">No snapshots yet. One is written a minute after you start changing the workspace.</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100">
          {recent.map((snap) => (
            <li key={snap.id} className="flex min-w-0 items-center gap-2 py-1.5 text-meta">
              <span className="min-w-0 flex-1 truncate text-slate-700" title={new Date(snap.at).toLocaleString()}>
                {when(snap.at)}
              </span>
              <button
                onClick={() => void restoreSnapshot(snap)}
                className="tap shrink-0 rounded-md border border-slate-200 px-1.5 py-0.5 font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
                title={`Restore the workspace as it was at ${new Date(snap.at).toLocaleString()}`}
              >
                Restore
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * The copies this browser keeps of the workspace, and — for the demo, which has no account behind
 * it — the way back to the beginning.
 *
 * They live beside the administration because they are about the copy in this browser rather than
 * about the work: a reset is undone by the snapshot the reset itself takes.
 */
function SnapshotsPanel() {
  const { snapshots, snapshotError, restoreSnapshot } = useSnapshotRing()

  return (
    <div className="space-y-3">
      <section data-snapshots className="rounded-xl border border-slate-200 bg-surface p-4 shadow-sm">
        <div className="flex items-center gap-1.5 text-meta font-bold uppercase tracking-wide text-slate-600">
          <History size={12} /> Snapshots
        </div>
        <p className="mt-0.5 text-meta text-slate-600">
          A copy is kept every minute while you work — the last 20. They live in this browser, so
          clearing its data removes them too; use Export for something that travels.
        </p>
        {snapshotError && <p className="mt-1 text-meta font-medium text-rose-600">{snapshotError}</p>}
        {snapshots.length === 0 ? (
          <p className="mt-1.5 text-meta text-slate-600">
            No snapshots yet. One is written a minute after you start changing the workspace.
          </p>
        ) : (
          <ul className="mt-1.5 max-h-80 divide-y divide-slate-100 overflow-auto rounded-md border border-slate-200">
            {snapshots.map((snap) => (
              <li key={snap.id} className="flex items-center gap-2 px-2 py-1 text-meta">
                <span className="min-w-0 flex-1 truncate text-slate-700" title={new Date(snap.at).toLocaleString()}>
                  {when(snap.at)}
                </span>
                <button
                  onClick={() => void restoreSnapshot(snap)}
                  className="tap shrink-0 rounded-md border border-slate-300 px-1.5 py-0.5 font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
                  title={`Restore the workspace as it was at ${new Date(snap.at).toLocaleString()}`}
                >
                  Restore
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** How long ago a copy was taken, in the words a person uses. The exact time is on the title. */
function when(at: number): string {
  const seconds = Math.max(0, Math.round((Date.now() - at) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return new Date(at).toLocaleString()
}
