# Design tooling

Three third-party design skills are installed under `.agents/skills/` for local agent work. They
are **developer-only aids**, not application or site dependencies: nothing in `src/`, `server/`,
`worker/` or `site/` imports them, and all three are safe to remove without changing the build.

The hard rule in [AGENTS.md](../AGENTS.md) still applies to the tooling: no tracking, no
third-party runtime requests, no externally hosted fonts and no cloud-AI dependency enters the
product. The project's [OpenSpec specs](../openspec/specs/board-model/spec.md), browser tests and
`AGENTS.md` remain normative when a skill suggests a different choice.

## What is installed

| Skill | Upstream pin | Scope |
| --- | --- | --- |
| `.agents/skills/web-design-guidelines` | `vercel-labs/web-interface-guidelines` at `434b7f9` and `vercel-labs/agent-skills` | Read-only source review against the bundled web interface checklist |
| `.agents/skills/impeccable` | `pbakaus/impeccable` at `ba1ff6f`, skill `4.13.16` | Optional local critique, audit, optimize and design workflows |
| `.agents/skills/design-taste-frontend` | `Leonxlnx/taste-skill` compact `2.6.0`, checked at `bada7b7` | Art direction, layout and copy experiments for the public site |

Each folder carries its upstream `LICENSE` and `UPSTREAM.md`. The two larger installs are copied
from their pinned upstream snapshots; the copywriting and generation assets in the taste package
are reference material only and must not be linked into the shipped site or app.

## Motion playground

`playground/` is a standalone vanilla HTML/CSS/JS page for trying small interaction animations
before they enter the application. It imports nothing from `src/`, is not part of the app or site
build, and has no third-party scripts:

```bash
npm run playground        # http://localhost:5180
```

Each demo has its own trigger and Reset, with shared playback speed and reduced-motion controls.
The page is a prototype bench, not a shipped feature; an accepted motion still needs an OpenSpec
change, app implementation, docs and regression tests.

## Safe use

- **Web Interface Guidelines:** load the skill and ask it to review a named file, route or
  component. Its rules are already a snapshot; it does not fetch external guidelines at review
  time. Treat findings as input to an OpenSpec change or test, not as an automatic rewrite.
- **Impeccable:** run it read-only against local source or a local development URL, for example:

  ```bash
  IMPECCABLE_OFFLINE=1 ./.agents/skills/impeccable/scripts/impeccable detect src/
  IMPECCABLE_OFFLINE=1 ./.agents/skills/impeccable/scripts/impeccable detect http://localhost:5173/app
  ```

  `.impeccable/config.json` turns telemetry and update checks off for this repository. Do not run
  its live-edit mode against the deployed instance or a shared environment. Its engine launcher
  downloads a pinned binary into the user's cache when it is first needed; that is optional
  developer tooling, not part of `npm install` or CI.
- **Taste Skill:** use it for public-site experiments or visual directions, not for the dense board
  interface or its accessibility behaviour. It must not add bundled fonts, external requests or
  generated assets to the site. The project override at the top of its `SKILL.md` states this.
