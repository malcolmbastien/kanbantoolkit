/**
 * What sharing one BoardModel saves when reading initiative health.
 *
 * A measurement, not a gate. It builds the seed and a stress board in memory, then reads every
 * initiative twice: once as a surface that builds a model per initiative (the old shape) and once
 * with one model shared across the reading.
 *
 *   npm run bench:health -- 1000
 */

import { buildBoardModel } from '../src/domain/boardModel'
import type { Graph } from '../src/domain/derive'
import { initiativeHealth } from '../src/domain/health'
import { createSeed } from '../src/domain/seed'
import { stressBoard } from '../src/domain/stressBoard'
import { isInitiativeItem } from '../src/domain/board'

const count = Number(process.argv[2] ?? 300)
const seed = createSeed()
const stress = stressBoard(count, seed.issueTypes)
const graph: Graph = {
  items: [...seed.items, ...stress.items],
  edges: [...seed.edges, ...stress.edges],
  links: [...seed.links, ...stress.links],
  placements: [...seed.placements, ...stress.placements],
  lanes: [...seed.lanes, ...stress.lanes],
}
const initiatives = graph.items.filter((item) => isInitiativeItem(item, seed.issueTypes))
const now = Date.now()

function timed(label: string, run: () => unknown): void {
  run()
  const times: number[] = []
  for (let i = 0; i < 3; i++) {
    const start = performance.now()
    run()
    times.push(performance.now() - start)
  }
  times.sort((a, b) => a - b)
  console.log(`${label.padEnd(38)} ${times[1].toFixed(1)} ms`)
}

console.log(`\n${count.toLocaleString()} cards, ${initiatives.length} initiatives\n`)
timed('health, model built per initiative', () => {
  for (const item of initiatives) initiativeHealth(item.id, graph, now)
})
timed('health, one shared model', () => {
  const model = buildBoardModel(graph)
  for (const item of initiatives) initiativeHealth(item.id, graph, now, model)
})
