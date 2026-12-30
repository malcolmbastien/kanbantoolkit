import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * tailwind-merge sorts classes into groups and keeps the last of each. It does not read the
 * theme, so a size it has never heard of — `text-meta` — is taken for a text *colour* and
 * dropped the moment a colour follows it in the same `cn(...)`. That is a silent 12px → 16px,
 * and it is why the cards workflow's WIP counter came out larger than the initiatives
 * workflow's: one is built with `cn` and a stage colour, the other is a plain className.
 *
 * So the scale is declared here. `src/lib/legibility.test.ts` fails if it stops being.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['micro', 'meta', 'body', 'title', 'heading', 'display'] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** A fresh id. Lives here so the store and the UI mint ids the same way. */
export function uid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}
