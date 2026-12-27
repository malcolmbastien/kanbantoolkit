import type { ReactNode } from 'react'
import { quoted, type WarningReference } from '@/domain/warningText'

/**
 * A warning's reason with the items it names turned into ways to open them. The text stays the
 * same sentence; only a quoted title that matches one of `refs` becomes a button.
 */
export function WarningReason({
  why,
  refs,
  onOpen,
}: {
  why: string
  refs?: WarningReference[]
  onOpen?: (id: string) => void
}): ReactNode {
  if (!refs || refs.length === 0 || !onOpen) return why
  const byToken = new Map<string, WarningReference>()
  for (const ref of refs) {
    const token = quoted(ref.title)
    if (!byToken.has(token)) byToken.set(token, ref)
  }
  if (byToken.size === 0) return why
  const tokens = [...byToken.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp)
  const pattern = new RegExp(`(${tokens.join('|')})`, 'g')
  return why.split(pattern).map((part, index) => {
    const ref = byToken.get(part)
    if (!ref) return part
    return (
      <button
        key={`${ref.id}-${index}`}
        type="button"
        data-warning-reference={ref.id}
        title={`Open ${ref.title}`}
        onClick={(event) => {
          event.stopPropagation()
          onOpen(ref.id)
        }}
        className="tap inline-flex max-w-full cursor-pointer items-center rounded px-0.5 font-medium text-indigo-700 hover:underline break-words focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500"
      >
        {part}
      </button>
    )
  })
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
