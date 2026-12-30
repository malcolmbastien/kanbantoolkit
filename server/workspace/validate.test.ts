import { describe, expect, it } from 'vitest'
import { parseHistory, parseVocabulary } from './validate'

const vocabularyWith = (issueTypes: unknown[]) =>
  parseVocabulary({ issueTypes, boardTemplates: [], boardCategories: [{ id: 'general', name: 'General' }], periods: [], objectives: [], keyResults: [] })

describe('a card type’s icon, as the server reads it', () => {
  it('keeps a known icon key, beside the name and colour', () => {
    const vocabulary = vocabularyWith([{ id: 't-bug', name: 'Bug', color: '#f43f5e', icon: 'bug' }])
    expect(vocabulary?.issueTypes).toEqual([{ id: 't-bug', name: 'Bug', color: '#f43f5e', icon: 'bug' }])
  })

  it('drops an unknown or absent icon rather than refusing the vocabulary', () => {
    const vocabulary = vocabularyWith([
      { id: 't-bug', name: 'Bug', color: '#f43f5e', icon: 'rocket-ship' },
      { id: 't-story', name: 'User Story', color: '#0ea5e9' },
    ])
    expect(vocabulary?.issueTypes).toEqual([
      { id: 't-bug', name: 'Bug', color: '#f43f5e' },
      { id: 't-story', name: 'User Story', color: '#0ea5e9' },
    ])
  })
})

describe('a cancelled delivery outcome, as the server reads it', () => {
  it('keeps a cancelled history entry as the delivery filing record', () => {
    expect(
      parseHistory([{ id: 'h-cancel', at: 10, kind: 'cancelled', note: 'No longer needed' }]),
    ).toEqual([{ id: 'h-cancel', at: 10, kind: 'cancelled', note: 'No longer needed' }])
  })
})
