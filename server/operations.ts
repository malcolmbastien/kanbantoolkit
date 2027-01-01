/**
 * The acts, by resource.
 *
 * A tool table, an HTTP route and the app are three doors to the same operations. The contract —
 * a caller, a plain input, a value or a refusal — is in `operations/shared.ts`; each resource is a
 * module beside it. This file is the one import path the doors use, so where a handler lives is a
 * review question rather than a change at every call site (task 270).
 */

export * from './operations/shared'
export * from './operations/boards'
export * from './operations/items'
export * from './operations/objectives'
export * from './operations/attention'
export * from './operations/activity'
export * from './operations/search'
export * from './operations/workspace'
export * from './operations/attachments'
export * from './operations/rituals'
