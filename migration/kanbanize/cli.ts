import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { DEFAULT_BOARDS, buildBericht, convert, describeError, summaryLines } from './convert.ts'
import { readExport } from './read.ts'
import { runAnhaenge, runEinspielen } from './upload.ts'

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

/**
 * Writes the three outputs of one run into a fresh directory beside `out` (same parent, so a rename
 * stays on one file system) and only then replaces `workspace.json`, `bericht.json` and `ueberlang/`
 * in `out`. Other files in `out` are left alone. On an error the temporary directory is removed and
 * `out` is as it was (a failure while moving the three into place is the one case that can leave a mix).
 */
function writeOutputs(out: string, files: { workspace: string; bericht: string; oversized: { cardId: number; html: string }[] }): void {
  mkdirSync(dirname(out), { recursive: true })
  const staging = mkdtempSync(join(dirname(out), `.${basename(out)}.neu-`))
  try {
    mkdirSync(join(staging, 'ueberlang'))
    for (const { cardId, html } of files.oversized) writeFileSync(join(staging, 'ueberlang', `${cardId}.html`), html)
    writeFileSync(join(staging, 'bericht.json'), files.bericht)
    writeFileSync(join(staging, 'workspace.json'), files.workspace)

    mkdirSync(out, { recursive: true })
    rmSync(join(out, 'ueberlang'), { recursive: true, force: true })
    renameSync(join(staging, 'ueberlang'), join(out, 'ueberlang'))
    renameSync(join(staging, 'bericht.json'), join(out, 'bericht.json'))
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
  konvertieren: {
    usage: 'konvertieren --export <Ordner> [--boards 20,23,24,25,26] --out <Ordner>',
    options: { export: { type: 'string' }, boards: { type: 'string' }, out: { type: 'string' } },
    required: ['export', 'out'],
    run(values) {
      const boards = boardsOf(values.boards)
      const out = resolve(values.out!)
      const converted = convert(readExport(resolve(values.export!)), { boards })
      const bericht = buildBericht(converted)
      writeOutputs(out, {
        workspace: JSON.stringify(converted.workspace),
        bericht: `${JSON.stringify(bericht, null, 2)}\n`,
        oversized: converted.oversized,
      })

      for (const line of summaryLines(bericht)) console.log(line)
      console.log(`workspace.json: ${join(out, 'workspace.json')}`)
      console.log(`bericht.json:   ${join(out, 'bericht.json')}`)
      if (converted.oversized.length > 0) console.log(`ueberlang:      ${join(out, 'ueberlang')}/`)
      return 0
    },
  },
  einspielen: {
    usage: 'einspielen --datei <Ordner>/workspace.json --url <Instanz>   (token in KT_TOKEN)',
    options: { datei: { type: 'string' }, url: { type: 'string' } },
    required: ['datei', 'url'],
    run: (values) => runEinspielen({ datei: values.datei!, url: values.url! }, process.env),
  },
  anhaenge: {
    usage: 'anhaenge --export <Ordner> --out <Ordner> --url <Instanz> [--boards 20,23,24,25,26]   (token in KT_TOKEN)',
    options: { export: { type: 'string' }, out: { type: 'string' }, url: { type: 'string' }, boards: { type: 'string' } },
    required: ['export', 'out', 'url'],
    run: (values) =>
      runAnhaenge(
        { exportDir: values.export!, outDir: values.out!, url: values.url!, ...(values.boards === undefined ? {} : { boards: boardsOf(values.boards) }) },
        process.env,
      ),
  },
}

function usage(): string {
  return ['Usage: npm run migrate:kanbanize -- <command> [options]', '', 'Commands:', ...Object.values(COMMANDS).map((c) => `  ${c.usage}`)].join('\n')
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
    return await command.run(values as Record<string, string | undefined>)
  } catch (error) {
    if (error instanceof UsageError || (error instanceof Error && 'code' in error && String(error.code).startsWith('ERR_PARSE_ARGS'))) {
      console.error(`${describeError(error)}\n${usage()}`)
      return 2
    }
    console.error(`Fehler: ${describeError(error)}`)
    return 1
  }
}

process.exitCode = await main(process.argv.slice(2))
