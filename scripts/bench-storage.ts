/**
 * What a browser's whole-workspace cache costs at scale.
 *
 * The client keeps the workspace in `localStorage` and snapshots it to IndexedDB as a ring. This
 * measures the shape of that decision rather than guessing: the serialized size of the persisted
 * slice, the time to write it and to read it back, at 1k, 5k and 10k cards. It runs in Node against
 * the same domain fixtures, so the numbers are about the data, not a particular browser's quota.
 *
 *   npm run bench:storage
 */

import { createSeed } from '../src/domain/seed'
import { stressBoard } from '../src/domain/stressBoard'
import type { Workspace } from '../server/workspace/types'

const sizes = (process.argv[2] ? [Number(process.argv[2])] : [1_000, 5_000, 10_000]).filter(Number.isFinite)

const seed = createSeed()

/** The fields a browser persists — the same shape the server's workspace read answers. */
function sliceFor(cards: number): Workspace {
  const stress = stressBoard(cards, seed.issueTypes)
  return {
    users: [...seed.users, ...stress.users],
    issueTypes: seed.issueTypes,
    items: [...seed.items, ...stress.items],
    edges: [...seed.edges, ...stress.edges],
    links: [...seed.links, ...stress.links],
    objectives: seed.objectives,
    periods: seed.periods,
    keyResults: seed.keyResults,
    boardTemplates: seed.boardTemplates,
    savedFilters: seed.savedFilters,
    collapsedLanes: {},
    boardId: seed.boardId,
    boards: [...seed.boards, stress.board],
    flows: [...seed.flows, ...stress.flows],
    lanes: [...seed.lanes, ...stress.lanes],
    placements: [...seed.placements, ...stress.placements],
  }
}

const measure = (run: () => unknown): number => {
  run()
  const times: number[] = []
  for (let i = 0; i < 3; i++) {
    const start = performance.now()
    run()
    times.push(performance.now() - start)
  }
  return times.sort((a, b) => a - b)[1]
}

console.log('\nCards   Serialized   Write    Read    Note')
for (const cards of sizes) {
  const slice = sliceFor(cards)
  let text = ''
  const write = measure(() => {
    text = JSON.stringify(slice)
  })
  const read = measure(() => {
    JSON.parse(text)
  })
  const mb = Buffer.byteLength(text) / (1024 * 1024)
  // localStorage is commonly ~5 MB per origin; a cache near that is a cache that will fail to save.
  const note = mb > 5 ? 'over a typical 5 MB origin quota' : mb > 4 ? 'close to a 5 MB quota' : 'within a 5 MB quota'
  console.log(
    `${String(cards).padEnd(7)} ${`${mb.toFixed(2)} MB`.padEnd(12)} ${`${write.toFixed(0)} ms`.padEnd(8)} ${`${read.toFixed(0)} ms`.padEnd(7)} ${note}`,
  )
}
console.log("\nHistory is not in this slice: the client reads a card's log on demand.")
