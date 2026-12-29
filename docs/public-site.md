# The public site

Kanban Toolkit is open-source software people self-host, and each workspace is a separately hosted
instance of it (the decision of 2026-10-24). That makes this a *project's* site: nothing to sell, no
plan to compare, no shared sign-in page — a person signs in at their own instance, on their own
domain. The site owes a visitor four answers: what this is, how to run it, where the documentation
is, and what the licence lets them do.

The site was built in tasks **151** and **163–167**, which are done; the commercial pages (153, 155,
156, 161, 162) and the help section (158) were cancelled. The backlog holds the task history; this
page holds the shape, the inventory, the content and the decisions.

## What this is, and what it is not

**It is** the front door, the argument, the install path, the guide, the trust set, status and
support, the changelog, the pages a machine reads (404, sitemap, robots, social cards) — and a link to
the documentation, which lives with the code rather than on this site.

**It is not** a shop. No pricing table, no plans, no trials, no invoices, no refund policy, and no
account created from a form on this domain.

## The shape

One origin, one build, one deploy. The app already ships as plain static files and runs with no
backend; the site is the same kind of thing and must not change that.

- **`/` is the home page. The app lives at `/app`.** Every app URL keeps its query
  (`/app?board=b-atlas&view=dashboard&item=…`), and `/?board=…` is redirected to `/app?board=…` so no
  link that exists today breaks.
- **The site is static HTML, and it needs no JavaScript to read.** Pages are rendered at build from
  `site/` into `dist/`, each with its own `<title>`, description, Open Graph tags and canonical URL.
  There is no server-rendered page.
- **The site's CSS is its own and small.** The app's bundle is not downloaded to read the home page.
  No third-party fonts, scripts or images — the same rule as the app.
- **No tracking, so nothing to consent to.** The only cookie is the session's, set after sign-in.
- **The crawler policy is per surface.** Public pages are indexable; the app is not — its pages are
  private work, and a search result naming a board would be the leak. `X-Robots-Tag: noindex` belongs
  to `/app` alone.
- **One workspace per instance.** The site never implies a hosted service with several workspaces,
  because there is no such thing: a deployment *is* a workspace (task 163), and the demo at `/app` is
  the one board anybody can look at without installing anything.

The build:

```
site/pages/**            one file per page, with its content and its own head
site/layout.html         nav + footer, shared
site/site.css            the site's own styles, no app bundle
scripts/build-site.ts    renders the pages into dist/, writes sitemap.xml and robots.txt
app/index.html           Vite's entry: the app, emitted to dist/app/
```

`npm run build` is `tsc -b && vite build && node scripts/build-site.ts && npm run build:server`; the last step
bundles the Node entry into `dist/server.js` and its backup worker into `dist/backup-worker.js`. Node 26 strips types, so the
build script is TypeScript and may import the existing markdown renderer (`src/lib/markdown.ts`)
without a loader.

## The pages

| Path | What it is for | JS | Indexed | Task |
| --- | --- | --- | --- | --- |
| `/` | what it is, and the two things a visitor can do: the demo, or install | no | yes | 152 (done), 164 |
| `/product/` | the features and the model, with the real UI | no | yes | 152 (done) |
| `/install/` | how to run it: one command, the configuration, TLS, and where the runbook is | no | yes | 164, 160, 128 |
| `/privacy/` | what the demo holds, who processes it, how to take it away | no | yes | 150 (done) |
| `/terms/` | the terms of open-source software you run yourself | no | yes | 150 (done) |
| `/security/` | how it is built, and what we do not claim | no | yes | 157 |
| `/sub-processors/` | every processor the demo is configured with | no | yes | 157 |
| `/app` | the application | yes | no | 151 (done) |
| `/404.html` | the page that says the path was wrong | no | no | 151 (done) |
| `/robots.txt`, `/sitemap.xml` | what a machine reads | — | — | 151 (done) |
| — | the documentation | — | — | 167 |

**Gone, and not coming back:** `/pricing/` (nothing is sold), `/signup/` (nobody signs up for a
workspace — they install one), `/signin/` (you sign in at your instance, not at the project's site),
`/app/account/billing`, `/refunds`, `/dpa`, `/about`, `/licence`, `/accessibility` and `/support` as
separate pages. Where one of them carried something still owed — the address to write to, the licence,
the accessibility target — it moves into the page that now owns it: support into the footer of every
page, the licence into `/install/` and the repository, accessibility into `/security/` and the issue
tracker.

**Removed 2026-10-24, after shipping:** `/help/`, `/status/` and `/changelog/`. The answers a person
needs live in the documentation (task 167) and in the app's own words; a status page for a deployment
nobody is on call for is a promise of monitoring this project does not have; and a change log on the
site duplicates the repository's own history and releases. The support address is in the footer of
every page, and the security address is in `security.txt`.

## What each page says

### `/` — the home page

One screen must answer three questions: what is this, why is it different, and what do I do next.

1. **Nav** — Features · Install · Docs · GitHub, then **Open the demo** (`/app`) and the primary
   action **Install**, which points at the install documentation on GitHub rather than a summary
   page on this site. One line, no mega-menu. The brand at the left wears the same
   `/favicon.svg` column mark as the browser tab and the app's top bars.
2. **Hero** — an H1 in the product's own words: *The open-source Kanban board that connects team
   work to OKRs*. One sentence under it names teams, program managers and leaders and says that
   options and delivery cards roll up into initiatives and OKRs, with progress and blockers counted
   from the same cards. Two actions: **Open the demo**, because the seeded board is the product's
   best argument and it needs no server at all, and **GitHub**.
3. **The product, shown** — a tabbed showcase of real screenshots captured from the built app and
   never a mock-up: the team board, Work map, Discovery flow, portfolio board and side drawer.
   Each caption names what the visible surface does.
4. **The strip under the hero** — four short, checkable facts, each a link into `/product/`: one
   shared board, one card in every view, progress counted from the cards, and open source.
5. **The whole team** — one board read three ways, one panel each. The **discovery flow** holds
   Ideas, Explore and Ready to commit and crosses one commitment gate into delivery. The **delivery
   flows** are the team's own kanban: Committed, In Progress and Done, split cells, WIP limits,
   Queue/Active marks, exit criteria, colours and icons, and a second flow for a different class of
   service. The **initiatives flow** reads the same delivery cards as the summary leaders and
   stakeholders see, so nothing is entered twice.
6. **Warnings and signals** — the five example signals a card carries (late start, overdue, stale,
   blocked, waiting on a dependency), then the same counts read one level up: an initiative's
   blocked, waiting, stale and unowned work, derived from the cards below. Nothing is flagged by
   hand.
7. **Every level of work** — team, program and portfolio boards side by side: the day-to-day work,
   how teams coordinate to deliver, and how the initiatives align to organisational goals and
   strategy. Below them a two-picture no-script carousel shows high-resolution captures of a program
   board rolling linked team workflows up and a portfolio board with its period summary, objective
   rail and focused objective inspector.
8. **Private by default** — the work stays on your own server, with no ads, analytics or
   third-party scripts; running it yourself is one process and one file.
9. **The promises that are unusual** — completely free, with no plans, seats or paid tier; no
   trackers; your export always works; it runs on your own machine, from one process and one file.
   Each links to the page that proves it.
10. **Footer** — the brand and one quiet line of small print (the licence, the privacy notice, "no
    tracking, no cookies" and the security address), then two groups: **Product** (the board, private
    by default, the live demo, install) and **Project** (the documentation, the REST and MCP docs,
    GitHub, the support address). Four groups of promotional labels was more footer than product;
    the shape is super-productivity's — a name, a handful of destinations, the licence said once.

**There is no cost section.** The price is one sentence in the promises — completely free, with no
plans, seats or paid tier — and the rest is evidence: the licence, the install page, the demo.

**The rule for every sentence:** it must be true of the code in this repository, and there must be
something to point at. A claim with no proof does not ship.

### `/product/` — features

The page the home page's claims link to, for the reader who has decided to care. A full-bleed hero
("Closer to the work, from every angle") introduces the product, followed by a compact grouped
section map linking every feature anchor, a bento showcase of core views (Timeline, Work map,
Discovery, Portfolio board and side drawer) with real captures and concise copy, then grouped feature
bands: The board; Measure & plan; Find & coordinate; Automate & own.
Each feature sits in a card with its copy and, where it has one, its real screenshot, covering:
automatic roll-ups; delivery flows; discovery before delivery; four detail levels; connections and external dependencies; the structured drawer (Details summary, stacked
warnings, blocked call-out, inline mentions and card references, comments, relationships, Files and
history); initiatives computed from the work below; Timeline with inline dates and an undated section;
the Work map; the portfolio period summary, objective rail and focused objective inspector; Flow
metrics; Planning history and Monte Carlo forecasts; the dashboard and derived warnings; Team,
Program and Portfolio boards; Search, saved views and share links; Today, Files and My work; the
inbox, watches and email; team roles, sign-in, live editing and the audit log; API tokens, REST and
MCP agent access; import, templates and backup; and owning the workspace yourself. It closes with
what is deliberately not automated (no generated cards, no guesses — the app never writes what nobody
wrote), then a dark call-to-action band to the demo and install page, and nothing about plans or
accounts.

### `/install/` — running it

The page the home page's action points at, and the only place on the site that answers "how do I have
this". It is the short path, not the manual:

- **What it is**: one Node process, one SQLite file, a directory of static files, and the same routes
  and rules as the Cloudflare Worker build.
- **Two roads**: `docker compose up -d` (one command, one volume — what CI builds and runs), and the
  three commands that image performs, for a machine without Docker. Both are quoted exactly as they
  are run, and the site check fails if either drifts.
- **What the first run does**: the migrations, the workspace named by the installation, and the first
  account as its administrator (task 163).
- **What you take on**: TLS, updates, backups, and being the support — four jobs, named as jobs.
- **The honest limits**: one instance, the file is the database, no horizontal scale, the live channel
  is one process, and no hosted backups or support. There is no reduced edition and nothing to unlock.
- **Keeping it up**: upgrade and restore in three lines each, ending at the docs' drill.
- **The licence**, named and what it asks (task 165).
- **Where to go next**: install, container, configure, TLS, upgrade, backup, MCP and identity by name —
  links to the documentation, plus the demo (task 167).

It replaces `/self-host/`, which is deleted: two pages about running it would be two pages that can
disagree, and the install page is the one a visitor needs. The *argument* for running it yourself is
not a page — it is three sentences on the home page, and the licence.

### The trust set

- `/privacy` and `/terms` — task 150's pages, already shipped. They name no payment provider, because
  there is none. A self-hoster is the controller of their own instance's data, and the notice says so
  plainly.
- `/sub-processors` — a table of every processor the **demo** is configured with: name, purpose, data,
  location, their terms. The list is derived from the deployment's own configuration wherever it can
  be, so it cannot quietly go stale.
- `/security` — how it is built (TLS, storage, hashed reporting IPs, no third-party scripts, no
  training on customer data, access, backups, disclosure), what is **not** claimed (no SOC 2, no ISO,
  no pen-test certificate until one exists), the accessibility target and its known gaps, and where to
  report a hole. A statement of what has not been done is the difference between a security page and
  an advertisement.

## The documentation is not on this site

The docs are markdown in this repository, rendered by GitHub, and readable in a clone (task 167). The
site carries **Docs** in the navigation and the footer and points at them; it does not hold a second
copy.

If the docs later need search or a version per release, a `docs.` subdomain is generated from the same
files. It is not a second manuscript.

## The promises ledger

Every claim the site makes has a page and a proof.

| The site says | What makes it true |
| --- | --- |
| no third-party requests, no trackers | the CSP in `public/_headers`, an e2e that records every request the public pages make |
| nothing is entered twice | the derivation unit tests, `/product/` |
| offline edits land | the queue, `e2e/account.spec.ts` |
| one card, many boards | placements, `docs/data-model-v2.md` |
| your export always works | `src/lib/exportWorkspace.ts`, `e2e/workspace.spec.ts` |
| it runs on your own machine, from one process and one file | task 128, `npm run server`, `npm run smoke:node`, `/install/` |
| the same routes and rules on both runtimes | `docs/server-runtime.md`, the second CI lane |
| one instance, one workspace | task 163, the server's refusal to make a second |
| the licence | task 165, `LICENSE`, `/install/` |
| no account needed to look | the demo at `/app`, which runs with no server |
| delete and erase are different promises | tasks 144 and 126 |

Rows that are gone with the plans: the lapsed-plan fallback, the free tier's limits, "cancel any
time", and the plan-to-enforcement table.

## Decisions to take

Each is a written decision before the page that depends on it is built. The first four are settled;
the rest are open.

1. **Nothing is sold** — *settled*. No pricing page, no plans, no merchant of record, no invoices, no
   refund policy, no billing record. Tasks 153, 155 and 156 are cancelled, and task 166 removed what
   was built of them: the columns, the panel and the audit action.
2. **One workspace per instance** — *settled*. A deployment is a team, and the install creates it
   (task 163). There is no sign-up page and no workspace switcher.
3. **No sign-in page on this site** — *settled*. A person signs in at their own instance, through the
   app's own door. A page here could only be about somebody else's deployment.
4. **Where the app lives** — *settled*. `/app`, with `/` as the home page.
5. **The licence** — *settled*: AGPL-3.0-or-later. It is named in `LICENSE`, `package.json`, the
   README, the site footer and `/install/` (task 165).
6. **Where the project lives** — *settled*: GitHub. The repository's URL, and therefore the Docs
   link, the source link and the place a security report goes, is one constant in the build
   (`REPO_URL`), not a page.
6b. **Who operates this site, and the law that applies to it** — **open**. The terms have no
   governing-law clause and no legal entity, unlike the sites this shape was taken from, because there
   is no company yet. When there is one, the entity, its address and the jurisdiction go in `/terms`
   §1 and §13 — and *that* is also the moment a DPA or an imprint page becomes meaningful.
7. **The demo instance's identity** — **open**. `/privacy` and `/sub-processors` describe *this*
   deployment, so somebody has to run one, and it needs a name that is not "Kanban Toolkit Cloud".

## Not planned, and why

- **A pricing page, or a "how is this free?" section** — there is no money in the product to explain.
- **A sign-in or sign-up page** — the instance's own door is the only one that means anything.
- **A hosted multi-tenant service** — the model the plans assumed, and the one task 163 removes.
- **A blog** — a channel, not a page. It needs a cadence; a blog whose last post is a year old argues
  against the product.
- **Customer stories, logo walls, testimonials** — there are no customers yet, and inventing proof is
  the one thing this project's house rules are most against.
- **Compare-us-to-them pages** — they date in weeks and are written about somebody else's product.
  `/product/` can carry the differences without naming a competitor.
- **Careers, press kit, brand page** — nothing to hire for or announce yet.
- **A template gallery** — the demo boards are the gallery; a separate page would be a second library
  to maintain.
- **A cookie banner** — there is nothing non-essential to consent to. Adding one would be a lie about
  what the site does.
- **Onboarding as a page** — the first five minutes are the demo board, not a tour.

## Order

```
163  the instance is the workspace   ──► 166  the bill leaves the schema
152  the home page (shipped)         ──► 164  the site is a project's site
160  the install page                ──► 128  install, upgrade, back up, restore
165  licence, contribution, security ──► 167  the docs live with the code
158  help       159  status       157  the trust set
```

164 comes first because it is the change that stops the site contradicting the product: it deletes
three pages, builds `/install/` and re-points every link that is now a dead end. 163 is its model
half. 165 and 167 come before the repository is announced, because a project with no licence and no
docs is a project nobody can run. 166 is cleanup that can follow, as long as it does.

## Launch checklist

Not a task, because it is a moment rather than work: every line must be true on the same afternoon.

- [ ] The domain resolves, HTTPS is on, and `SITE_URL` is the canonical origin everywhere.
- [ ] `REPO_URL` points at the real repository; the Docs, Source, Contribute and Licence links resolve.
- [ ] The licence is decided, in `LICENSE`, and named in `package.json`, the README, the footer and `/install/`.
- [ ] A fresh machine follows `/install/` and the docs from nothing to a running instance, without help.
- [ ] A real mailbox answers support and security; `security.txt` has an expiry in the future.
- [ ] `/pricing/`, `/signin/` and `/signup/` are gone, and nothing links to them.
- [ ] The Access gate is off, `/app` is `noindex`, every public page is in `sitemap.xml`.
- [ ] A backup exists and one restore has been performed (task 119).
- [ ] Somebody reads the support address in the footer, and the expectation they answer on is the one they can keep.
- [ ] The promises ledger above has no row without a green test.

## The rules this plan inherits

From `AGENTS.md`, without exception: the dependency rule binds the site exactly as it binds the app —
the forbidden services are named there, not repeated here, and `npm run scan` is the check. Sign-in
is the operator's own OIDC issuer, never a vendor the product chose. The site is static, so it adds no runtime
dependency to the app — and the app must still run, and still be usable, with no server at all.
