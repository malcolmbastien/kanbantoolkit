/**
 * The migration of what exists, rehearsed against the shape it came from.
 *
 * The database is built by the *old* migrations and given the rows a real instance would have had —
 * an owner and a member in `members`, an invitation with no token, a board and a card. Then the new
 * files run, and the test asks the only question that matters: did anybody lose an ability, and did
 * anything they wrote disappear?
 */

import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { migrate } from './migrate'
import type { Migration } from './migrate'
import { fromSqlite } from './sqlite'

const DIR = new URL('../migrations/', import.meta.url)

const all: Migration[] = readdirSync(DIR)
  .filter((file) => /^\d{4}_.+\.sql$/.test(file))
  .sort()
  .map((file) => ({ version: Number(file.slice(0, 4)), name: file, sql: readFileSync(new URL(file, DIR), 'utf8') }))

/** The shape before the two axes: everything up to and including the leases. */
const OLD = 7

function oldDatabase() {
  const raw = new DatabaseSync(':memory:')
  for (const migration of all.filter((entry) => entry.version <= OLD)) raw.exec(migration.sql)

  raw.exec(`
    INSERT INTO users (id, name, email) VALUES ('u-owner', 'Ada', 'ada@example.com');
    INSERT INTO users (id, name, email) VALUES ('u-member', 'Grace', 'grace@example.com');
    INSERT INTO members (user_id, role) VALUES ('u-owner', 'owner');
    INSERT INTO members (user_id, role) VALUES ('u-member', 'member');

    -- An invitation from before there were tokens: it can never become a link.
    INSERT INTO invites (email, role) VALUES ('newcomer@example.com', 'member');

    INSERT INTO boards (id, name, band, description, position) VALUES ('b-1', 'Atlas', 'team', 'Kept.', 0);
    INSERT INTO lanes (id, board_id, parent_id, position, name, workflow, stage)
      VALUES ('l-1', 'b-1', NULL, 0, 'Backlog', 'cards', 'backlog');
    INSERT INTO items (id, title, type_id, created_at, rev) VALUES ('i-1', 'A card', 't-card', 1700000000000, 3);
    INSERT INTO placements (id, board_id, item_id, lane_id) VALUES ('p-1', 'b-1', 'i-1', 'l-1');
  `)

  return fromSqlite(raw)
}

describe('the migration from one role column to two axes', () => {
  it('leaves every existing person with the ability they had', async () => {
    const db = oldDatabase()
    const result = await migrate(db, all)

    expect(result.applied).toEqual(all.filter((migration) => migration.version > OLD).map((migration) => migration.version))
    expect(result.version).toBe(all.at(-1)!.version)

    // The owner administers the instance and the workspace; the member remains a member here and
    // keeps the editing they could already do.
    expect(await db.all('SELECT user_id, role FROM instance_members ORDER BY user_id')).toEqual([
      { user_id: 'u-member', role: 'member' },
      { user_id: 'u-owner', role: 'admin' },
    ])
    expect(await db.all('SELECT user_id, role FROM workspace_members ORDER BY user_id')).toEqual([
      { user_id: 'u-member', role: 'editor' },
      { user_id: 'u-owner', role: 'admin' },
    ])
  })

  it('drops an invitation that could never have become a link', async () => {
    const db = oldDatabase()
    await migrate(db, all)

    // The choice is the migration's, and it is asserted rather than trusted to the comment above it.
    expect(await db.all('SELECT * FROM invites')).toEqual([])
  })

  it('changes no work at all, and gives every row the one workspace', async () => {
    const db = oldDatabase()
    const before = await db.all<Record<string, unknown>>('SELECT * FROM items')
    const boardsBefore = await db.all<Record<string, unknown>>('SELECT * FROM boards')
    const placementsBefore = await db.all<Record<string, unknown>>('SELECT * FROM placements')

    await migrate(db, all)

    // The scope is the one thing added; nothing that was there moved, and no id changed. Two
    // columns carry the difference by design — the estimate that was taken away, and the creator
    // that was added — so the comparison is over the columns both shapes share.
    const unscoped = (rows: Array<Record<string, unknown>>) =>
      rows.map(({ workspace_id: _scope, ...rest }) => rest)
    const withoutEstimate = (rows: Array<Record<string, unknown>>) => rows.map(({ size: _estimate, ...rest }) => rest)
    const withoutCreator = (rows: Array<Record<string, unknown>>) =>
      rows.map(({ created_by_id: _creator, ...rest }) => rest)
    // ...and whether a filed-away item's work was done, which arrived with the archive's two words.
    const withoutDisposition = (rows: Array<Record<string, unknown>>) =>
      rows.map(({ discarded: _discarded, ...rest }) => rest)
    // ...and the day the work is promised for, which is a date on the card rather than about it.
    const withoutDue = (rows: Array<Record<string, unknown>>) =>
      rows.map(({ due_date: _due, ...rest }) => rest)
    // ...and where the work lives elsewhere, which is a reference the card carries.
    const withoutLink = (rows: Array<Record<string, unknown>>) =>
      rows.map(({ external_label: _label, external_url: _url, ...rest }) => rest)
    // ...and the ticks on exit criteria, which are marks on a card, not its work.
    const withoutMarks = (rows: Array<Record<string, unknown>>) =>
      rows.map(({ criteria_checks: _checks, ...rest }) => rest)
    // ...and a board's links, whose column now names workflows rather than boards.
    const withoutBoardLinks = (rows: Array<Record<string, unknown>>) =>
      rows.map(
        ({ linked_board_ids: _legacy, linked_workflows: _workflows, board_category_id: _category, label_ids: _labels, access_mode: _access, ...rest }) => rest,
      )
    // ...and each card's last-updated stamp, added by migration 69 and filled from its history.
    const withoutUpdateStamp = (rows: Array<Record<string, unknown>>) =>
      rows.map(({ updated_at: _updated, ...rest }) => rest)
    // ...and the initiative kind column migration 72 renamed to initiative_category_id.
    const withoutInitiativeKind = (rows: Array<Record<string, unknown>>) =>
      rows.map(({ initiative_type_id: _kind, ...rest }) => ({ ...rest, initiative_category_id: null }))

    expect(
      withoutUpdateStamp(
        withoutMarks(withoutLink(withoutDue(withoutDisposition(withoutCreator(unscoped(await db.all('SELECT * FROM items'))))))),
      ),
    ).toEqual(withoutInitiativeKind(withoutEstimate(withoutUpdateStamp(before))))
    expect(withoutBoardLinks(unscoped(await db.all('SELECT * FROM boards')))).toEqual(withoutBoardLinks(boardsBefore))
    expect(unscoped(await db.all('SELECT * FROM placements'))).toEqual(placementsBefore)
    expect(before[0]).toMatchObject({ title: 'A card', rev: 3 })

    for (const table of ['items', 'boards', 'placements', 'lanes', 'people', 'issue_types', 'item_log']) {
      const rows = await db.all<{ workspace_id: string | null }>(`SELECT workspace_id FROM ${table}`)
      expect(rows.every((row) => row.workspace_id === 'workspace'), table).toBe(true)
    }
    expect(await db.all('SELECT id, name FROM workspaces')).toEqual([{ id: 'workspace', name: 'Kanban Toolkit' }])
  })

  it('retires the table that answered two questions with one column', async () => {
    const db = oldDatabase()
    await migrate(db, all)

    expect(await db.get("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'members'")).toBeUndefined()
  })
})
