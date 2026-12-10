/**
 * Say which browser tests passed only on a retry.
 *
 * A retry that hides a flaky test is worse than a failure: the suite stays green and the flake is
 * never fixed. The JSON reporter writes every attempt; this reads it and prints a warning per spec
 * that needed more than one. It never fails the build — a flake is a finding for a person, not a
 * reason to block a merge that otherwise passed.
 *
 *   node scripts/test-retries.mjs test-results/results.json
 */

import { readFileSync } from 'node:fs'

const path = process.argv[2] ?? 'test-results/results.json'
let report
try {
  report = JSON.parse(readFileSync(path, 'utf8'))
} catch {
  console.log(`No Playwright JSON report at ${path}; nothing to summarise.`)
  process.exit(0)
}

const retried = []
const walk = (suite, file) => {
  for (const spec of suite.specs ?? []) {
    const attempts = (spec.tests ?? []).reduce((most, test) => Math.max(most, test.results?.length ?? 0), 0)
    if (attempts > 1) retried.push({ file, title: spec.title, attempts, ok: spec.ok })
  }
  for (const child of suite.suites ?? []) walk(child, child.file ?? file)
}
for (const suite of report.suites ?? []) walk(suite, suite.file)

if (retried.length === 0) {
  console.log('No test needed a retry.')
  process.exit(0)
}
for (const test of retried) {
  const line = `${test.file ?? 'unknown file'} :: ${test.title} — ${test.attempts} attempts, ${test.ok ? 'passed' : 'failed'}`
  console.log(`::warning title=Flaky browser test::${line}`)
}
console.log(`${retried.length} test(s) needed a retry.`)
