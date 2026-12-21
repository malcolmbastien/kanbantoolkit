import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { DEFAULT_BOARDS, buildReport, convert, describeError, summaryLines } from './convert.ts'
import { readExport } from './read.ts'
import { runAttachments, runImport } from './upload.ts'

/**
 * The command line of the Kanbanize migration: `npm run migrate:kanbanize -- <command> [options]`.
 *
 * This file parses arguments and writes files; the work is in `convert.ts` (conversion) and `upload.ts`
 * (the two commands that talk to an instance). A command is an entry in `COMMANDS`: its options, its
 * usage line and a function that runs it and returns the exit code, directly or as a promise.
 */

interface Command {
  usage: string
  options: Record<string, { type: 'string' }>
  /** The options that must be given. */
  required: string[]
  run(values: Record<string, string | undefined>): number | Promise<number>
}

class UsageError extends Error {}

/** Standard third-party trademark boilerplate for the source application. */
export const TRADEMARK_NOTICE =
  'Kanbanize and Businessmap are trademarks of Businessmap Ltd. Kanban Toolkit is not affiliated with, associated with, authorized by, endorsed by, or sponsored by Businessmap Ltd.'

/**
 * Writes the three outputs of one run into a fresh directory beside `out` (same parent, so a rename
 * stays on one file system) and only then replaces `workspace.json`, `report.json` and `oversized/`
 * in `out`. Other files in `out` are left alone. On an error the temporary directory is removed and
 * `out` is as it was (a failure while moving the three into place is the one case that can leave a mix).
 */
function writeOutputs(out: string, files: { workspace: string; report: string; oversized: { cardId: number; html: string }[] }): void {
  mkdirSync(dirname(out), { recursive: true })
  const staging = mkdtempSync(join(dirname(out), `.${basename(out)}.new-`))
  try {
    mkdirSync(join(staging, 'oversized'))
    for (const { cardId, html } of files.oversized) writeFileSync(join(staging, 'oversized', `${cardId}.html`), html)
    writeFileSync(join(staging, 'report.json'), files.report)
    writeFileSync(join(staging, 'workspace.json'), files.workspace)

    mkdirSync(out, { recursive: true })
    rmSync(join(out, 'oversized'), { recursive: true, force: true })
    renameSync(join(staging, 'oversized'), join(out, 'oversized'))
    renameSync(join(staging, 'report.json'), join(out, 'report.json'))
    renameSync(join(staging, 'workspace.json'), join(out, 'workspace.json'))
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
}

function boardsOf(value: string | undefined): number[] {
  if (value === undefined) return DEFAULT_BOARDS
  const ids = value.split(',').map((part) => (/^\d+$/.test(part.trim()) ? Number(part.trim()) : NaN))
  if (ids.length === 0 || ids.some((id) => !Number.isSafeInteger(id))) throw new UsageError('--boards takes a comma-separated list of board numbers')
  return ids
}

const COMMANDS: Record<string, Command> = {
  convert: {
    usage: 'convert --export <folder> [--boards 20,23,24,25,26] --out <folder>',
    options: { export: { type: 'string' }, boards: { type: 'string' }, out: { type: 'string' } },
    required: ['export', 'out'],
    run(values) {
      const boards = boardsOf(values.boards)
      const out = resolve(values.out!)
      const converted = convert(readExport(resolve(values.export!)), { boards })
      const report = buildReport(converted)
      writeOutputs(out, {
        workspace: JSON.stringify(converted.workspace),
        report: `${JSON.stringify(report, null, 2)}\n`,
        oversized: converted.oversized,
      })

      for (const line of summaryLines(report)) console.log(line)
      console.log(`workspace.json: ${join(out, 'workspace.json')}`)
      console.log(`report.json:    ${join(out, 'report.json')}`)
      if (converted.oversized.length > 0) console.log(`oversized:      ${join(out, 'oversized')}/`)
      return 0
    },
  },
  import: {
    usage: 'import --file <folder>/workspace.json --url <instance>   (token in KT_TOKEN)',
    options: { file: { type: 'string' }, url: { type: 'string' } },
    required: ['file', 'url'],
    run: (values) => runImport({ file: values.file!, url: values.url! }, process.env),
  },
  attachments: {
    usage: 'attachments --export <folder> --out <folder> --url <instance> [--boards 20,23,24,25,26]   (token in KT_TOKEN)',
    options: { export: { type: 'string' }, out: { type: 'string' }, url: { type: 'string' }, boards: { type: 'string' } },
    required: ['export', 'out', 'url'],
    run: (values) =>
      runAttachments(
        { exportDir: values.export!, outDir: values.out!, url: values.url!, ...(values.boards === undefined ? {} : { boards: boardsOf(values.boards) }) },
        process.env,
      ),
  },
}

function usage(): string {
  return ['Usage: npm run migrate:kanbanize -- <command> [options]', '', 'Commands:', ...Object.values(COMMANDS).map((c) => `  ${c.usage}`), '', TRADEMARK_NOTICE].join('\n')
}

async function main(argv: string[]): Promise<number> {
  const [name, ...rest] = argv
  const command = name === undefined ? undefined : COMMANDS[name]
  if (!command) {
    console.error(usage())
    return 2
  }
  try {
    const { values } = parseArgs({ args: rest, options: command.options, allowPositionals: false, strict: true })
    const missing = command.required.filter((option) => values[option] === undefined)
    if (missing.length > 0) throw new UsageError(`missing ${missing.map((m) => `--${m}`).join(', ')}`)
    const code = await command.run(values as Record<string, string | undefined>)
    if (code === 0) console.log(TRADEMARK_NOTICE)
    return code
  } catch (error) {
    if (error instanceof UsageError || (error instanceof Error && 'code' in error && String(error.code).startsWith('ERR_PARSE_ARGS'))) {
      console.error(`${describeError(error)}\n${usage()}`)
      return 2
    }
    console.error(`Error: ${describeError(error)}`)
    return 1
  }
}

process.exitCode = await main(process.argv.slice(2))
