# Tasks

## 1. The port

- [x] 1.1 Copy `migration/kanbanize/` from the PR branch; add the tsconfig reference, vitest include, npm script and dev dependencies.
- [x] 1.2 English surface: commands `convert`/`import`/`attachments`, output filenames and report keys, warning codes, summaries and errors.

## 2. The adaptation

- [x] 2.1 Drop colour/related/exit-criteria/lane-kind mappings, each reported by its dropped-code; refused hierarchy/dependency fallbacks report as dropped, never as related.
- [x] 2.2 Port the test suites to the adapted expectations; converter output still passes the server's own parsers.

## 3. The proof

- [x] 3.1 Fixture conversion runs end-to-end via the CLI (convert only; import/attachments against a throwaway instance stay manual).
- [x] 3.2 README rewritten for the English surface, including what is not migrated.

## 4. Checks

- [x] 4.1 `npm test`
- [x] 4.2 `npm run typecheck`
- [x] 4.3 `npm run lint`
- [x] 4.4 `npm run spec:validate`
- [x] 4.5 `npm run scan`
- [x] 4.6 `npm run portable`
- [x] 4.7 `npm run docs:check` and `npm run build`
