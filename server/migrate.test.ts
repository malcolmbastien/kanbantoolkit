/**
 * The server's migrations, rehearsed against a database that already has rows.
 *
 * The property that matters is not "the files run" — they always do — but that running them over
 * data written by the previous shape keeps that data. A migration that reseeded would pass a test
 * that only counted tables.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { migrate, schemaVersion } from './migrate'
import type { Migration } from './migrate'
import { fromSqlite } from './sqlite'

const DIR = new URL('../migrations/', import.meta.url)

const files = readdirSync(DIR)
  .filter((file) => /^\d{4}_.+\.sql$/.test(file))
  .sort()
  .map((file) => readFileSync(new URL(file, DIR), 'utf8'))

const all: Migration[] = files.map((sql, index) => ({ version: index + 1, name: `${index + 1}`, sql }))

describe('the server schema', () => {
  it('applies every file, in order, and says where it is', async () => {
    const db = fromSqlite(new DatabaseSync(':memory:'))

    const result = await migrate(db, all)
    expect(result.applied).toEqual(all.map((migration) => migration.version))
    expect(result.version).toBe(all.length)
    expect(await schemaVersion(db)).toBe(all.length)
  })

  it('does not run what has already run', async () => {
    const db = fromSqlite(new DatabaseSync(':memory:'))
    await migrate(db, all)

    const again = await migrate(db, all)
    expect(again.applied).toEqual([])
    expect(again.version).toBe(all.length)
  })

  it('carries what exists through a later migration', async () => {
    const raw = new DatabaseSync(':memory:')
    // The shape *before* the workspace became a row: no `workspaces` table, no `workspace_id`, and
    // every migration since still to run. That is the database a real self-hoster has when they
    // upgrade. Named by version rather than counted from the end, so adding a migration does not
    // quietly move the line this test draws.
    const since = 18
    const older = all.filter((migration) => migration.version < since)
    for (const migration of older) raw.exec(migration.sql)
    raw.exec(`
      INSERT INTO boards (id, name, band, description, position) VALUES ('b-1', 'Atlas', 'team', 'Kept.', 0);
      INSERT INTO items (id, title, type_id, created_at, rev) VALUES ('i-1', 'A card', 't-card', 1700000000000, 3);
    `)

    const db = fromSqlite(raw)
    const result = await migrate(db, all)

    // Behind, and it knows it: only the ones it is missing run.
    expect(result.applied).toEqual(all.filter((migration) => migration.version >= since).map((migration) => migration.version))
    expect(result.version).toBe(all.length)
    // Nothing was reseeded: the board and the card are still the ones that were there…
    expect(await db.get('SELECT name FROM boards WHERE id = ?1', ['b-1'])).toEqual({ name: 'Atlas' })
    expect(await db.get("SELECT title, rev, workspace_id FROM items WHERE id = 'i-1'")).toEqual({
      title: 'A card',
      rev: 3,
      workspace_id: 'workspace',
    })
    // …and the migration that made the workspace a row gave them theirs.
    expect(await db.get("SELECT name FROM workspaces WHERE id = 'workspace'")).toEqual({ name: 'Kanban Toolkit' })
  })

  it('adds mentions to notes written before mentions existed, without losing the note', async () => {
    const raw = new DatabaseSync(':memory:')
    const before = all.filter((migration) => migration.version < 34)
    for (const migration of before) raw.exec(migration.sql)
    raw.exec(`
      INSERT INTO items (id, title, type_id, created_at, workspace_id) VALUES ('i-1', 'A card', 't-card', 0, 'workspace');
      INSERT INTO item_log (item_id, id, at, kind, note, workspace_id) VALUES ('i-1', 'l-1', 0, 'noted', 'Before mentions', 'workspace');
    `)

    const db = fromSqlite(raw)
    await migrate(db, all)
    expect(await db.get("SELECT note, mentions FROM item_log WHERE id = 'l-1'")).toEqual({
      note: 'Before mentions',
      mentions: null,
    })
  })

  it('turns an objective’s period label into a period record, and drops the score', async () => {
    const raw = new DatabaseSync(':memory:')
    for (const migration of all.filter((candidate) => candidate.version < 36)) raw.exec(migration.sql)
    raw.exec(`
      INSERT INTO objectives (id, title, period, status, score, workspace_id) VALUES
        ('o-1', 'Grow', 'FY26 Q4', 'scored', 0.7, 'workspace'),
        ('o-2', 'Ship', 'FY26 Q4', 'active', NULL, 'workspace'),
        ('o-3', 'Later', 'FY27 Q1', 'active', 45, 'workspace');
    `)

    const db = fromSqlite(raw)
    await migrate(db, all)

    // A label was one period, not one per objective: both quarters are made once, with no window.
    const periods = await db.all<{ id: string; name: string; start: string | null; end: string | null }>(
      'SELECT id, name, start, end FROM periods ORDER BY name',
    )
    expect(periods.map((period) => [period.name, period.start, period.end])).toEqual([
      ['FY26 Q4', null, null],
      ['FY27 Q1', null, null],
    ])

    const objectives = await db.all<{ id: string; period_id: string }>(
      'SELECT id, period_id FROM objectives ORDER BY id',
    )
    expect(objectives[0].period_id).toBe(objectives[1].period_id)
    expect(objectives[0].period_id).toBe(periods[0].id)
    expect(objectives[2].period_id).toBe(periods[1].id)

    const columns = (await db.all<{ name: string }>('PRAGMA table_info(objectives)')).map((column) => column.name)
    expect(columns).not.toContain('score')
    expect(columns).not.toContain('period')
    // The old lifecycle status was dropped with the unused field it named.
    expect(columns).not.toContain('status')
  })

  it('takes the bill away and keeps the workspace it belonged to', async () => {
    const raw = new DatabaseSync(':memory:')
    // A database from before task 166: the workspace carries an owner and a billing record.
    const since = 21
    for (const migration of all.filter((candidate) => candidate.version < since)) raw.exec(migration.sql)
    raw.exec(`
      INSERT INTO users (id, name, email) VALUES ('u-1', 'Ada', 'ada@example.com');
      UPDATE workspaces SET name = 'Atlas', owner_id = 'u-1', billing_email = 'billing@atlas.example',
        company_name = 'Atlas Ltd', billing_reference = 'cus_1', plan = 'Team'
       WHERE id = 'workspace';
      INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ('workspace', 'u-1', 'admin');
      INSERT INTO boards (id, name, band, description, position, workspace_id)
        VALUES ('b-1', 'Atlas', 'team', 'Kept.', 0, 'workspace');
    `)

    const db = fromSqlite(raw)
    const result = await migrate(db, all)
    // 21 drops the bill; 22 adds the password column. Both are "later" than the database this
    // fixture writes, so both run — and the point of the test is that the workspace survives them.
    expect(result.applied).toEqual(all.filter((migration) => migration.version >= since).map((migration) => migration.version))
    expect(result.version).toBe(all.length)

    // The workspace, its name, its administrator and its work are all still there…
    expect(await db.get("SELECT name FROM workspaces WHERE id = 'workspace'")).toEqual({ name: 'Atlas' })
    expect(await db.get("SELECT role FROM workspace_members WHERE user_id = 'u-1'")).toEqual({ role: 'admin' })
    expect(await db.get("SELECT name FROM boards WHERE id = 'b-1'")).toEqual({ name: 'Atlas' })
    // …and the commercial columns are not.
    const columns = (await db.all<{ name: string }>('PRAGMA table_info(workspaces)')).map((column) => column.name)
    for (const gone of ['owner_id', 'billing_email', 'company_name', 'billing_reference', 'plan']) {
      expect(columns, gone).not.toContain(gone)
    }
  })

  it('turns linked boards into links to their initiatives workflow', async () => {
    const raw = new DatabaseSync(':memory:')
    for (const migration of all.filter((candidate) => candidate.version < 68)) raw.exec(migration.sql)
    raw.exec(`
      INSERT INTO boards (id, name, band, description, linked_board_ids, position, workspace_id)
      VALUES
        ('b-team', 'Team', 'team', '', NULL, 0, 'workspace'),
        ('b-program', 'Program', 'program', '', '["b-team","b-missing"]', 1, 'workspace');
      INSERT INTO board_flows (id, workspace_id, board_id, kind, name, position)
      VALUES
        ('f-team-cards', 'workspace', 'b-team', 'cards', 'Cards', 0),
        ('f-team-init', 'workspace', 'b-team', 'initiatives', 'Initiatives', 0);
    `)

    const db = fromSqlite(raw)
    await migrate(db, all)

    expect(await db.get("SELECT linked_workflows FROM boards WHERE id = 'b-team'")).toEqual({
      linked_workflows: null,
    })
    expect(await db.get("SELECT linked_workflows FROM boards WHERE id = 'b-program'")).toEqual({
      linked_workflows: '[{"boardId":"b-team","flowId":"f-team-init"}]',
    })
    const columns = (await db.all<{ name: string }>('PRAGMA table_info(boards)')).map((column) => column.name)
    expect(columns).toContain('linked_workflows')
    expect(columns).not.toContain('linked_board_ids')
  })

  it('stamps existing cards with their last change when adding the update clock', async () => {
    const raw = new DatabaseSync(':memory:')
    for (const migration of all.filter((candidate) => candidate.version < 69)) raw.exec(migration.sql)
    raw.exec(`
      INSERT INTO items (id, title, type_id, created_at, resolved_at, archived_at, workspace_id)
      VALUES
        ('i-fresh', 'Fresh', 't-card', 1000, NULL, NULL, 'workspace'),
        ('i-moved', 'Moved', 't-card', 1000, NULL, NULL, 'workspace'),
        ('i-done', 'Done', 't-card', 1000, 2000, NULL, 'workspace'),
        ('i-filed', 'Filed', 't-card', 1000, NULL, 3000, 'workspace');
      INSERT INTO item_log (item_id, id, at, kind, workspace_id)
      VALUES ('i-moved', 'l-1', 1500, 'moved', 'workspace');
    `)

    const db = fromSqlite(raw)
    await migrate(db, all)
    const stamps = await db.all<{ id: string; updated_at: number }>(
      'SELECT id, updated_at FROM items ORDER BY id',
    )
    expect(Object.fromEntries(stamps.map((row) => [row.id, row.updated_at]))).toEqual({
      'i-done': 2000,
      'i-filed': 3000,
      'i-fresh': 1000,
      'i-moved': 1500,
    })
  })

  it('gives boards a discovery flow and moves old Backlog work into it', async () => {
    const raw = new DatabaseSync(':memory:')
    raw.exec('PRAGMA foreign_keys = ON')
    for (const migration of all.filter((candidate) => candidate.version < 71)) raw.exec(migration.sql)
    raw.exec(`
      INSERT INTO issue_types (id, workspace_id, name, color) VALUES
        ('t-story', 'workspace', 'User Story', '#0ea5e9'),
        ('t-init', 'workspace', 'Initiative', '#6366f1'),
        ('t-none', 'workspace', 'None', '#64748b');
      INSERT INTO boards (id, workspace_id, name, band, description, position) VALUES
        ('b-team', 'workspace', 'Team', 'team', '', 0),
        ('b-program', 'workspace', 'Program', 'program', '', 1),
        ('b-port', 'workspace', 'Portfolio', 'portfolio', '', 2);
      INSERT INTO board_flows (id, workspace_id, board_id, kind, name, position) VALUES
        ('f-team-cards', 'workspace', 'b-team', 'cards', 'Cards', 0),
        ('f-team-init', 'workspace', 'b-team', 'initiatives', 'Initiatives', 0),
        ('f-program-init', 'workspace', 'b-program', 'initiatives', 'Initiatives', 0),
        ('f-port-cards', 'workspace', 'b-port', 'cards', 'Cards', 0);
      INSERT INTO lanes (id, workspace_id, board_id, parent_id, position, name, flow_id, stage) VALUES
        ('root-f-team-cards', 'workspace', 'b-team', NULL, 0, '', 'f-team-cards', NULL),
        ('backlog-f-team-cards', 'workspace', 'b-team', 'root-f-team-cards', 0, 'Backlog', 'f-team-cards', 'backlog'),
        ('backlog-cell-f-team-cards', 'workspace', 'b-team', 'backlog-f-team-cards', 0, 'Idea', 'f-team-cards', NULL),
        ('ns-f-team-cards', 'workspace', 'b-team', 'root-f-team-cards', 1, 'Not Started', 'f-team-cards', 'notStarted'),
        ('ip-f-team-cards', 'workspace', 'b-team', 'root-f-team-cards', 2, 'In Progress', 'f-team-cards', 'inProgress'),
        ('done-f-team-cards', 'workspace', 'b-team', 'root-f-team-cards', 3, 'Done', 'f-team-cards', 'done'),
        ('root-f-team-init', 'workspace', 'b-team', NULL, 0, '', 'f-team-init', NULL),
        ('backlog-f-team-init', 'workspace', 'b-team', 'root-f-team-init', 0, 'Backlog', 'f-team-init', 'backlog'),
        ('ns-f-team-init', 'workspace', 'b-team', 'root-f-team-init', 1, 'Not Started', 'f-team-init', 'notStarted'),
        ('ip-f-team-init', 'workspace', 'b-team', 'root-f-team-init', 2, 'In Progress', 'f-team-init', 'inProgress'),
        ('done-f-team-init', 'workspace', 'b-team', 'root-f-team-init', 3, 'Done', 'f-team-init', 'done'),
        ('root-f-program-init', 'workspace', 'b-program', NULL, 0, '', 'f-program-init', NULL),
        ('backlog-f-program-init', 'workspace', 'b-program', 'root-f-program-init', 0, 'Backlog', 'f-program-init', 'backlog'),
        ('ns-f-program-init', 'workspace', 'b-program', 'root-f-program-init', 1, 'Not Started', 'f-program-init', 'notStarted'),
        ('done-f-program-init', 'workspace', 'b-program', 'root-f-program-init', 2, 'Done', 'f-program-init', 'done'),
        ('root-f-port-cards', 'workspace', 'b-port', NULL, 0, '', 'f-port-cards', NULL),
        ('backlog-f-port-cards', 'workspace', 'b-port', 'root-f-port-cards', 0, 'Backlog', 'f-port-cards', 'backlog'),
        ('ns-f-port-cards', 'workspace', 'b-port', 'root-f-port-cards', 1, 'Not Started', 'f-port-cards', 'notStarted'),
        ('done-f-port-cards', 'workspace', 'b-port', 'root-f-port-cards', 2, 'Done', 'f-port-cards', 'done');
      INSERT INTO items (id, workspace_id, title, type_id, created_at, rev) VALUES
        ('card-backlog', 'workspace', 'Old backlog card', 't-story', 10, 1),
        ('init-backlog', 'workspace', 'Old backlog initiative', 't-init', 10, 1),
        ('child-delivery', 'workspace', 'Delivery child', 't-story', 10, 1),
        ('card-ns', 'workspace', 'Not started card', 't-story', 10, 1),
        ('port-card', 'workspace', 'Portfolio backlog card', 't-story', 10, 1);
      INSERT INTO item_log (item_id, id, at, kind, note, from_stage, to_stage, workspace_id) VALUES
        ('card-ns', 'log-ns', 20, 'moved', 'Not Started → In Progress', 'notStarted', 'inProgress', 'workspace');
      INSERT INTO placements (id, workspace_id, board_id, item_id, lane_id, rank) VALUES
        ('p-cb', 'workspace', 'b-team', 'card-backlog', 'backlog-cell-f-team-cards', 0),
        ('p-ib', 'workspace', 'b-team', 'init-backlog', 'backlog-f-team-init', 0),
        ('p-child', 'workspace', 'b-team', 'child-delivery', 'ns-f-team-cards', 0),
        ('p-ns', 'workspace', 'b-team', 'card-ns', 'ns-f-team-cards', 1),
        ('p-port', 'workspace', 'b-port', 'port-card', 'backlog-f-port-cards', 0);
      INSERT INTO edges (id, workspace_id, kind, from_id, to_id) VALUES
        ('e-1', 'workspace', 'decomposition', 'init-backlog', 'child-delivery');
      INSERT INTO board_templates (id, workspace_id, name, band) VALUES ('tpl-old', 'workspace', 'Old', 'team');
      INSERT INTO template_flows (template_id, key, kind, name, position) VALUES ('tpl-old', 'f0', 'cards', 'Cards', 0);
      INSERT INTO template_lanes (template_id, key, flow_key, parent_key, position, name, stage) VALUES
        ('tpl-old', 'k0', 'f0', NULL, 0, 'Backlog', 'backlog'),
        ('tpl-old', 'k1', 'f0', 'k0', 0, 'Idea', NULL),
        ('tpl-old', 'k2', 'f0', NULL, 1, 'Ready', 'notStarted'),
        ('tpl-old', 'k3', 'f0', NULL, 2, 'Done', 'done');
    `)

    const db = fromSqlite(raw)
    await migrate(db, all)

    const discoveryFlows = await db.all<{ board_id: string }>(
      "SELECT board_id FROM board_flows WHERE kind = 'discovery' ORDER BY board_id",
    )
    expect(discoveryFlows.map((row) => row.board_id)).toEqual(['b-program', 'b-team'])
    const teamDiscovery = await db.get<{ id: string }>(
      "SELECT id FROM board_flows WHERE board_id = 'b-team' AND kind = 'discovery'",
    )
    const teamStages = await db.all<{ name: string; stage: string }>(
      'SELECT name, stage FROM lanes WHERE flow_id = ?1 AND parent_id IS NOT NULL ORDER BY position',
      [teamDiscovery!.id],
    )
    expect(teamStages).toEqual([
      { name: 'Ideas', stage: 'ideas' },
      { name: 'Explore', stage: 'explore' },
      { name: 'Ready to commit', stage: 'readyToCommit' },
    ])
    const ideasLane = await db.get<{ id: string }>(
      "SELECT id FROM lanes WHERE flow_id = ?1 AND stage = 'ideas'",
      [teamDiscovery!.id],
    )
    const teamPlacements = await db.all<{ item_id: string; lane_id: string }>(
      'SELECT item_id, lane_id FROM placements WHERE board_id = ?1 ORDER BY item_id',
      ['b-team'],
    )
    expect(teamPlacements.find((p) => p.item_id === 'card-backlog')?.lane_id).toBe(ideasLane!.id)
    expect(teamPlacements.find((p) => p.item_id === 'init-backlog')?.lane_id).toBe(ideasLane!.id)
    expect(teamPlacements.find((p) => p.item_id === 'card-ns')?.lane_id).toBe('ns-f-team-cards')

    const converted = await db.get<{ type_id: string; initiative_category_id: string | null }>(
      "SELECT type_id, initiative_category_id FROM items WHERE id = 'init-backlog'",
    )
    expect(converted).toEqual({ type_id: 't-none', initiative_category_id: null })
    // Migration 72 renamed the initiative kind column and both kind tables to categories.
    expect(await db.get("SELECT 1 AS present FROM pragma_table_info('items') WHERE name = 'initiative_type_id'")).toBeUndefined()
    expect(await db.get("SELECT 1 AS present FROM pragma_table_info('items') WHERE name = 'initiative_category_id'")).toEqual({ present: 1 })
    expect(await db.get("SELECT 1 AS present FROM sqlite_master WHERE type = 'table' AND name IN ('board_initiative_types', 'template_initiative_types')")).toBeUndefined()
    expect(await db.get("SELECT 1 AS present FROM sqlite_master WHERE type = 'table' AND name IN ('board_initiative_categories', 'template_initiative_categories')")).toEqual({ present: 1 })
    const convertedLog = await db.get<{ note: string }>(
      "SELECT note FROM item_log WHERE item_id = 'init-backlog' AND kind = 'edited'",
    )
    expect(convertedLog?.note).toContain('was Initiative')
    const movedLog = await db.get<{ note: string }>(
      "SELECT note FROM item_log WHERE item_id = 'card-backlog' AND kind = 'moved' LIMIT 1",
    )
    expect(movedLog?.note).toBe('Backlog → Discovery: Ideas')

    expect((await db.get<{ stage: string }>("SELECT stage FROM lanes WHERE id = 'ns-f-team-cards'"))?.stage).toBe('committed')
    expect((await db.get<{ stage: string }>("SELECT stage FROM lanes WHERE id = 'ns-f-port-cards'"))?.stage).toBe('committed')
    expect(await db.get("SELECT 1 AS gone FROM lanes WHERE id IN ('backlog-f-team-cards', 'backlog-cell-f-team-cards', 'backlog-f-port-cards')")).toBeUndefined()
    expect((await db.get<{ lane_id: string }>("SELECT lane_id FROM placements WHERE item_id = 'port-card'"))?.lane_id).toBe('ns-f-port-cards')
    expect((await db.get<{ from_stage: string; to_stage: string }>("SELECT from_stage, to_stage FROM item_log WHERE id = 'log-ns'"))).toEqual({
      from_stage: 'committed',
      to_stage: 'inProgress',
    })
    const templateLanes = await db.all<{ key: string; name: string; stage: string | null; position: number }>(
      "SELECT key, name, stage, position FROM template_lanes WHERE template_id = 'tpl-old' ORDER BY position, key",
    )
    expect(templateLanes).toEqual([
      { key: 'k2', name: 'Ready', stage: 'committed', position: 0 },
      { key: 'k3', name: 'Done', stage: 'done', position: 1 },
    ])
  })

  it('leaves the version where it was when a file fails, so the next attempt starts it again', async () => {
    const db = fromSqlite(new DatabaseSync(':memory:'))
    await migrate(db, all)

    const broken: Migration[] = [{ version: all.length + 1, name: 'broken', sql: 'CREATE TABLE ok (id TEXT); CREATE TABLE bad (id TEXT REFERENCES nothing (id));' }]
    await expect(migrate(db, broken)).rejects.toThrow(/broken failed/)
    expect(await schemaVersion(db)).toBe(all.length)
    // The half-applied statement went with the rollback.
    expect(await db.get("SELECT name FROM sqlite_master WHERE name = 'ok'")).toBeUndefined()
  })
})
