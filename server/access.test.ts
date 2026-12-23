/**
 * The authorization core, asked directly.
 *
 * Route tests prove a guard is wired; these prove the rule underneath it: a direct role, a group
 * grant, an administrator repairing a workspace they are not on, and the same 404 for "missing" and
 * "not yours".
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { resolveWorkspace } from './access'
import type { Database } from './db'
import { fromSqlite } from './sqlite'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function database(): Database {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

async function world(): Promise<Database> {
  const db = database()
  for (const id of ['w-a', 'w-b']) await db.run('INSERT INTO workspaces (id, name) VALUES (?1, ?2)', [id, id])
  for (const id of ['u-direct', 'u-group', 'u-admin', 'u-outside']) {
    await db.run('INSERT INTO users (id, name, email) VALUES (?1, ?1, ?2)', [id, `${id}@example.com`])
    await db.run('INSERT INTO instance_members (user_id, role) VALUES (?1, ?2)', [id, id === 'u-admin' ? 'admin' : 'member'])
  }
  await db.run("INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ('w-a', 'u-direct', 'editor')")
  await db.run("INSERT INTO groups (id, name) VALUES ('g-designers', 'Designers')")
  await db.run("INSERT INTO group_members (group_id, user_id) VALUES ('g-designers', 'u-group')")
  await db.run("INSERT INTO group_workspace_roles (group_id, workspace_id, role) VALUES ('g-designers', 'w-b', 'viewer')")
  return db
}

describe('resolveWorkspace', () => {
  it('reads a direct role, and refuses a workspace the person is not in', async () => {
    const db = await world()
    expect(await resolveWorkspace(db, 'u-direct', false, undefined)).toEqual({ id: 'w-a', role: 'editor', source: 'direct' })
    expect(await resolveWorkspace(db, 'u-direct', false, 'w-b')).toBeUndefined()
  })

  it('lets a group grant be the way in, with its name as the source', async () => {
    const db = await world()
    expect(await resolveWorkspace(db, 'u-group', false, 'w-b')).toEqual({
      id: 'w-b',
      role: 'viewer',
      source: 'group:Designers',
      groupName: 'Designers',
    })
  })

  it('lets an instance administrator repair a workspace they are not on, if it exists', async () => {
    const db = await world()
    expect(await resolveWorkspace(db, 'u-admin', true, 'w-b')).toEqual({ id: 'w-b', role: 'admin', source: 'instance' })
    expect(await resolveWorkspace(db, 'u-admin', true, 'missing')).toBeUndefined()
  })

  it('gives the same empty answer for a missing workspace and one somebody cannot see', async () => {
    const db = await world()
    expect(await resolveWorkspace(db, 'u-outside', false, 'missing')).toBeUndefined()
    expect(await resolveWorkspace(db, 'u-outside', false, 'w-a')).toBeUndefined()
  })
})

/** Remove comments so a documentation sentence cannot look like an import declaration. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

/** Relative import specifiers that survive TypeScript's type erasure. */
function runtimeSpecifiers(source: string): string[] {
  const text = stripComments(source)
  const out: string[] = []
  const declarations = /^[ \t]*(?:import|export)\s+(type\s+)?([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/gm
  for (const match of text.matchAll(declarations)) {
    if (match[1]) continue
    const clause = match[2]!.trim()
    const brace = clause.indexOf('{')
    let runtime: boolean
    if (brace === -1) {
      runtime = true
    } else {
      const before = clause.slice(0, brace).replace(/,\s*$/, '').trim()
      if (before) {
        runtime = true
      } else {
        const inner = clause.slice(brace + 1, clause.lastIndexOf('}'))
        const parts = inner.split(',').map((part) => part.trim()).filter(Boolean)
        runtime = parts.length === 0 || parts.some((part) => !/^type\s/.test(part))
      }
    }
    if (runtime) out.push(match[3]!)
  }
  for (const match of text.matchAll(/^[ \t]*import\s+['"]([^'"]+)['"]/gm)) out.push(match[1]!)
  for (const match of text.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) out.push(match[1]!)
  return out
}

function findCycle(graph: Map<string, string[]>): string[] | undefined {
  const state = new Map<string, 1 | 2>()
  const stack: string[] = []
  const visit = (node: string): string[] | undefined => {
    state.set(node, 1)
    stack.push(node)
    for (const next of graph.get(node) ?? []) {
      if (state.get(next) === 1) {
        const start = stack.indexOf(next)
        return [...stack.slice(start), next]
      }
      if (!state.has(next)) {
        const found = visit(next)
        if (found) return found
      }
    }
    stack.pop()
    state.set(node, 2)
    return undefined
  }
  for (const node of graph.keys()) {
    if (state.has(node)) continue
    const found = visit(node)
    if (found) return found
  }
  return undefined
}


describe('the server import graph', () => {
  const root = fileURLToPath(new URL('.', import.meta.url))

  function sourceFiles(directory: string): string[] {
    const files: string[] = []
    for (const name of readdirSync(directory)) {
      const path = join(directory, name)
      if (statSync(path).isDirectory()) files.push(...sourceFiles(path))
      else if (path.endsWith('.ts') && !path.endsWith('.test.ts')) files.push(path)
    }
    return files
  }

  function resolveRelative(from: string, specifier: string): string | undefined {
    if (!specifier.startsWith('.')) return undefined
    const base = resolve(dirname(from), specifier)
    for (const candidate of [base, `${base}.ts`, join(base, 'index.ts')]) {
      try {
        if (statSync(candidate).isFile()) return candidate
      } catch {
        // Not this candidate.
      }
    }
    return undefined
  }

  it('ignores type-only imports and keeps mixed imports', () => {
    expect(runtimeSpecifiers("import type { A } from './a'\nimport { type B, type C } from './b'")).toEqual([])
    expect(runtimeSpecifiers("import { type A, fn } from './c'\nexport { type B } from './d'")).toEqual(['./c'])
  })

  it('has no runtime import cycle in the server modules', () => {
    const files = sourceFiles(root)
    const graph = new Map<string, string[]>()
    for (const file of files) {
      const edges = runtimeSpecifiers(readFileSync(file, 'utf8'))
        .map((specifier) => resolveRelative(file, specifier))
        .filter((target): target is string => Boolean(target))
      graph.set(file, edges)
    }
    const cycle = findCycle(graph)
    expect(cycle?.map((file) => relative(root, file))).toBeUndefined()
  })
})
