# Design

`src/lib/workspacePreload.ts` owns one handle per preloaded screen (`TodayView`, `FilesView`)
holding both the in-flight promise and the resolved module. The loader
dedupes imports, records the module when it resolves and clears the promise on failure so a retry
is possible. `WorkspaceShell` schedules Today and Files 150 ms after mount and the rail's Today and
Files entries call the preload functions on pointer enter, pointer down and focus.

`App.tsx` renders a thin screen wrapper per view: when the module handle is filled it renders the
component synchronously, avoiding a fresh lazy suspension; a cold screen still goes through
`React.lazy` inside Suspense. The Suspense fallback `ViewLoading` draws the shared rail skeleton and
the main page shape using the existing home surface tokens, so the first load also keeps the
workspace chrome.
