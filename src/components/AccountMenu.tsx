import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Code2, ListChecks, LifeBuoy, LogOut, Settings2, ShieldCheck, UserRound } from 'lucide-react'
import { useStore } from '@/store'

// A dialog nobody has opened yet is not part of the first download — and neither is the sign-in
// surface, which a person uses once and then never again.
const ProfileDialog = lazy(() => import('./ProfileDialog').then((module) => ({ default: module.ProfileDialog })))
const DeveloperDialog = lazy(() => import('./DeveloperDialog').then((module) => ({ default: module.DeveloperDialog })))
const SignInPanel = lazy(() => import('./SignInPanel').then((module) => ({ default: module.SignInPanel })))
import { loadAuth, signOut, useAuth } from '@/lib/auth'
import { signedInAs } from '@/lib/identity'
import { ACCOUNT_EVENT } from '@/lib/shellEvents'
import { cn } from '@/lib/utils'
import { usePhone } from '@/lib/viewport'
import { Sheet, SheetItem } from './Sheet'

/** Leave: end the session and stop being anyone in this workspace. One door for every Sign out. */
export async function signOutHere(): Promise<void> {
  await signOut()
  signedInAs(null)
}

/** Whether the account has a place on this instance: a person signed in, or a way to become one. */
export function useAccountOffered(): boolean {
  const auth = useAuth()
  const hasDoor = auth.providers.length > 0 || auth.dev || auth.password || auth.setup
  return auth.loaded && Boolean(auth.user || hasDoor)
}

/**
 * Who you are here.
 *
 * The control only exists when the instance offers a way in — or when somebody *is* in: a session
 * outlives the provider that made it, and a signed-in person must always be able to see who they
 * are and to leave. With no provider and no session — the static tier, or a deployment that has
 * closed its doors — it renders nothing, exactly as before.
 *
 * In a narrow window the bar has no room for the button: the phone's More names the person and
 * opens this menu by event (`openAccountMenu`), and the menu is a sheet. It stays mounted there all
 * the same, so a link that opens it — a refused sign-in, an invitation — still does.
 */
export function AccountMenu() {
  const auth = useAuth()
  const phone = usePhone()
  // A sign-in that did not finish lands on `?auth=denied`; the menu opens itself to say why.
  const [profileOpen, setProfileOpen] = useState(() => {
    if (typeof window === 'undefined') return false
    // The preferences link in a digest arrives here: it names the profile, not the menu.
    return new URLSearchParams(window.location.search).get('profile') === '1'
  })
  const [developerOpen, setDeveloperOpen] = useState(false)
  const [open, setOpen] = useState(() => {
    if (typeof window === 'undefined') return false
    const query = new URLSearchParams(window.location.search)
    // A refused sign-in opens the menu to say why, and an invitation link opens it because the whole
    // reason the person is here is to accept one.
    return query.get('auth') === 'denied' || Boolean(query.get('invite')) || Boolean(query.get('link'))
  })
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDivElement>(null)


  // Asked once by the instance gate above this; asking again here would be a second question with
  // the same answer.


  // A popover that stays put while you click inside it, and gets out of the way otherwise. A sheet
  // closes on its own veil.
  useEffect(() => {
    if (!open || phone) return
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open, phone])

  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener(ACCOUNT_EVENT, show)
    return () => window.removeEventListener(ACCOUNT_EVENT, show)
  }, [])

  const hasDoor = auth.providers.length > 0 || auth.dev || auth.password || auth.setup
  if (!auth.loaded || (!auth.user && !hasDoor)) return null



  async function onSignOut() {
    setBusy(true)
    await signOutHere()
    setBusy(false)
    setOpen(false)
  }

  const initial = auth.user?.name.trim().charAt(0).toUpperCase()

  /** The menu's rows, said once for the popover and the sheet. */
  const actions: Array<{ key: string; icon: ReactNode; label: string; run: () => void; disabled?: boolean } | { key: string; href: string; icon: ReactNode; label: string }> = auth.user
    ? [
        {
          key: 'mywork',
          icon: <ListChecks size={phone ? 20 : 13} />,
          label: 'My work',
          run: () => {
            setOpen(false)
            useStore.getState().setMyWork(true)
          },
        },
        {
          key: 'profile',
          icon: <Settings2 size={phone ? 20 : 13} />,
          label: 'Profile',
          run: () => {
            setOpen(false)
            setProfileOpen(true)
          },
        },
        {
          key: 'developer',
          icon: <Code2 size={phone ? 20 : 13} />,
          label: 'Developer',
          run: () => {
            setOpen(false)
            setDeveloperOpen(true)
          },
        },
        // Admin is the instance's own administration, so it is offered only to the people who have
        // it. The server checks again; this is the courtesy, not the rule.
        ...(auth.user.instanceRole === 'admin' || auth.user.role === 'admin'
          ? [
              {
                key: 'admin',
                icon: <ShieldCheck size={phone ? 20 : 13} />,
                label: 'Admin',
                run: () => {
                  setOpen(false)
                  // Admin is organisation-level, so it leaves the board in front. An open board
                  // design is an unsaved draft; leaving must say so rather than keep it behind a
                  // screen that has no Save control.
                  const state = useStore.getState()
                  if (!state.editMode) {
                    state.setView('admin')
                    return
                  }
                  state.askConfirm({
                    title: 'Leave design?',
                    body: 'Unsaved changes lost.',
                    confirmLabel: 'Discard',
                    danger: true,
                    onConfirm: () => {
                      const after = useStore.getState()
                      after.cancelEdit()
                      after.setView('admin')
                    },
                  })
                },
              },
            ]
          : []),
        // Somebody inside still needs a way out to a person. The project answers on its own tracker
        // rather than in a mailbox — an address published in an app is somebody's inbox for as long
        // as the app exists — so this is the repository's issue form.
        {
          key: 'help',
          href: 'https://github.com/malcolmbastien/kanbantoolkit/issues/new/choose',
          icon: <LifeBuoy size={phone ? 20 : 13} />,
          label: 'Help & support',
        },
        { key: 'signout', icon: <LogOut size={phone ? 20 : 13} />, label: 'Sign out', run: () => void onSignOut(), disabled: busy },
      ]
    : []

  const signIn = (
    <Suspense fallback={null}>
      <SignInPanel
        onSignedIn={(user) => {
          signedInAs(user)
          // Signing in is the end of the menu's business: the trigger becomes the person.
          setOpen(false)
        }}
      />
    </Suspense>
  )

  const dialogs = (
    <>
      {profileOpen && (
        <Suspense fallback={null}>
          <ProfileDialog onClose={() => setProfileOpen(false)} onSaved={() => void loadAuth()} />
        </Suspense>
      )}
      {developerOpen && (
        <Suspense fallback={null}>
          <DeveloperDialog onClose={() => setDeveloperOpen(false)} />
        </Suspense>
      )}
    </>
  )

  if (phone) {
    return (
      <>
        {dialogs}
        <Sheet
          open={open}
          onClose={() => setOpen(false)}
          title={auth.user ? 'Account' : 'Sign in'}
          menu={Boolean(auth.user)}
          lead={
            auth.user && (
              <div className="px-4 pb-2 pt-2">
                <p className="truncate text-body font-medium text-slate-900">{auth.user.name}</p>
                <p className="truncate text-meta text-slate-600">{auth.user.email}</p>
                <p className="mt-1 text-micro uppercase tracking-wide text-slate-600">{auth.user.role}</p>
              </div>
            )
          }
        >
          {auth.user ? (
            actions.map((action) =>
              'href' in action ? (
                <a
                  key={action.key}
                  role="menuitem"
                  href={action.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-title text-slate-800 hover:bg-slate-100"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center text-slate-600">{action.icon}</span>
                  <span data-sheet-label className="min-w-0 flex-1 truncate">
                    {action.label}
                  </span>
                </a>
              ) : (
                <SheetItem
                  key={action.key}
                  icon={<span className="text-slate-600">{action.icon}</span>}
                  label={action.label}
                  disabled={action.disabled}
                  onSelect={action.run}
                />
              ),
            )
          ) : (
            <div className="px-4 py-3">{signIn}</div>
          )}
        </Sheet>
      </>
    )
  }

  const row = 'tap flex w-full items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-meta text-slate-600 hover:bg-slate-50 hover:text-slate-900'

  return (
    <div ref={ref} className="relative">
      {dialogs}

      <button
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'tap flex items-center justify-center gap-1.5 rounded-md border px-2 py-1 text-meta font-medium transition',
          auth.user
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            : 'border-slate-200 bg-surface text-slate-600 hover:text-slate-900',
        )}
        title={auth.user ? `${auth.user.email} — ${auth.user.role}` : 'Sign in'}
      >
        {auth.user?.avatarUrl ? (
          <img
            src={auth.user.avatarUrl}
            alt=""
            className="size-[20px] shrink-0 rounded-full object-cover ring-1 ring-surface"
          />
        ) : initial ? (
          <span className="grid size-[20px] place-items-center rounded-full bg-solid-emerald-600 text-micro font-semibold text-white">
            {initial}
          </span>
        ) : (
          <UserRound size={13} />
        )}
        <span className="max-w-[120px] truncate">{auth.user ? auth.user.name : 'Sign in'}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 max-h-[calc(100vh-4rem)] w-64 overflow-y-auto rounded-lg border border-slate-200 bg-surface p-2 shadow-lg">
          {auth.user ? (
            <>
              <div className="px-1.5 pb-2">
                <p className="truncate text-body font-medium text-slate-900">{auth.user.name}</p>
                <p className="truncate text-meta text-slate-500">{auth.user.email}</p>
                <p className="mt-1 text-micro uppercase tracking-wide text-slate-400">{auth.user.role}</p>
              </div>
              {actions.map((action) =>
                'href' in action ? (
                  <a key={action.key} href={action.href} target="_blank" rel="noreferrer noopener" className={row}>
                    {action.icon} {action.label}
                  </a>
                ) : (
                  <button
                    key={action.key}
                    onClick={action.run}
                    disabled={action.disabled}
                    className={cn(row, action.key === 'signout' && 'disabled:opacity-50')}
                  >
                    {action.icon} {action.label}
                  </button>
                ),
              )}
            </>
          ) : (
            signIn
          )}
        </div>
      )}
    </div>
  )
}
