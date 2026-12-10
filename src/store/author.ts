/**
 * Whose changes these are, outside the store's own body.
 *
 * Kept in step by a subscription to `meUserId`, so a helper can stamp a log entry at the moment it
 * is written without every caller carrying the identity.
 */

let author: string | undefined

export const currentAuthor = (): string | undefined => author
export const setCurrentAuthor = (id: string | undefined): void => {
  author = id
}
