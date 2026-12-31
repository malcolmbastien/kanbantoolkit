# Design

`WorkspaceShell`'s rail becomes a flex column on desktop (`md:h-full md:overflow-hidden`). Its nav,
Categories and Labels sit inside `[data-home-rail-scroll]` (`min-h-0 flex-1 md:overflow-y-auto`),
while the Workspace settings button sits in `[data-home-rail-footer]` (`mt-3 shrink-0`) below a
divider. On narrow windows the rail still flows naturally above the main content; the footer
follows the rail content as before. A browser test at a short desktop viewport verifies the footer
stays in the viewport and in place while the inner rail scrolls.
