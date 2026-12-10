# Supply chain and dependency policy

Everything this project ships is either its own code or a package it names in `package.json`. The
checks below keep the second part small, current and reproducible.

## What gates a change

`npm run ci:local` and CI run the same commands:

- **`npm audit --omit=dev --audit-level=high`** fails the build on a high or critical advisory in a
  production dependency — the packages that end up in the image.
- **`npm audit --audit-level=high`** prints development-only findings without failing the build.
  Development tools run on the build machine, not on the instance, but a finding there is still
  worth reading and upgrading.
- **`npm run scan`** enforces the hard rule in `AGENTS.md`: no vendor analytics, tracking, cloud AI or
  third-party font host.

## Pins and updates

- **GitHub Actions are pinned by commit**, with the release named in a trailing comment. A tag is a
  moving target; a commit is not. A new version is a reviewed diff rather than a surprise.
- **The Docker base is pinned by digest** in both stages of `Dockerfile`. The digest names the
  multi-architecture index, so an `amd64` and an `arm64` build still come from the same release.
- **Dependabot** proposes lockfile, Actions and base-image updates. Security updates are grouped so a
  lockfile-only fix is one small review; version bumps arrive separately.
- **Cadence.** Patch and security updates as they arrive. A major upgrade is a deliberate change with
  its own task, because a major is a decision and not a refresh.

## When you bump a base image

```bash
docker buildx imagetools inspect node:26-alpine    # prints the current index digest
```

Put the new digest in both `FROM` lines, then run `docker build -t kanbantoolkit:local .` and the
image job's assertions. The base carries a shell for debugging and a Node 26 runtime; see the base
image survey in the `Dockerfile` before switching family.

## What must never enter the build context

`.dockerignore` excludes `.env` and every `.env.*` file except `.env.example`, plus `.dev.vars`,
`.wrangler`, local SQLite files and `backups/`. A secret copied into a build context can be read from
the image layer by anyone who pulls it, and excluding it here is cheaper than rotating it later.

## CSV exports

A CSV export is a copy of the workspace's own data, and fields are written exactly as they are —
including a title that starts with `=`, `+`, `-` or `@`. That is deliberate: a spreadsheet may read
such a value as a formula, but prefixing or stripping it would make the export disagree with the
board it claims to copy. Open an export from somebody you do not trust in a spreadsheet that does not
execute formulas, or import it as plain text first. The alternative — a lossy export — hides the
same problem while breaking the file's purpose.

The fidelity rule is documented in `src/domain/csv.ts` beside the serialiser, and the tests assert it.

## Reporting a vulnerability

See [`../SECURITY.md`](../SECURITY.md) for the private channel and the scope of what is in scope.
