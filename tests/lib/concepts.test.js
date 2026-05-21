import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/firebase.js', () => ({ db: {} }))

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  getDocs: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
}))

import { getConcepts, getConceptBySlug, getConceptsBySlugs } from '@/lib/concepts.js'
import { getDocs } from 'firebase/firestore'

const mockDoc = (id, data) => ({ id, data: () => data })

beforeEach(() => vi.clearAllMocks())

describe('getConcepts', () => {
  it('returns ok:true with mapped data on success', async () => {
    getDocs.mockResolvedValue({
      docs: [
        mockDoc('abc', { name: 'Dichotomy of Control', slug: 'dichotomy-of-control' }),
      ],
    })
    const result = await getConcepts()
    expect(result.ok).toBe(true)
    expect(result.data).toHaveLength(1)
    expect(result.data[0].id).toBe('abc')
    expect(result.data[0].name).toBe('Dichotomy of Control')
  })

  it('returns ok:false with error message when Firestore throws', async () => {
    getDocs.mockRejectedValue(new Error('Network error'))
    const result = await getConcepts()
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Network error')
  })
})

describe('getConceptBySlug', () => {
  it('returns ok:true with the matching concept', async () => {
    getDocs.mockResolvedValue({
      empty: false,
      docs: [mockDoc('xyz', { name: 'Memento Mori', slug: 'memento-mori' })],
    })
    const result = await getConceptBySlug('memento-mori')
    expect(result.ok).toBe(true)
    expect(result.data.slug).toBe('memento-mori')
  })

  it('returns ok:false when no concept matches the slug', async () => {
    getDocs.mockResolvedValue({ empty: true, docs: [] })
    const result = await getConceptBySlug('not-a-concept')
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Concept not found')
  })

  it('returns ok:false with error message when Firestore throws', async () => {
    getDocs.mockRejectedValue(new Error('Timeout'))
    const result = await getConceptBySlug('memento-mori')
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Timeout')
  })
})

describe('getConceptsBySlugs', () => {
  it('returns ok:true with concepts matching the given slugs', async () => {
    getDocs.mockResolvedValue({
      docs: [
        mockDoc('abc', { name: 'Amor Fati', slug: 'amor-fati' }),
        mockDoc('def', { name: 'Memento Mori', slug: 'memento-mori' }),
      ],
    })
    const result = await getConceptsBySlugs(['amor-fati', 'memento-mori'])
    expect(result.ok).toBe(true)
    expect(result.data).toHaveLength(2)
    expect(result.data[0].slug).toBe('amor-fati')
  })

  it('returns ok:true with empty array when called with empty slugs', async () => {
    const result = await getConceptsBySlugs([])
    expect(result.ok).toBe(true)
    expect(result.data).toHaveLength(0)
    expect(getDocs).not.toHaveBeenCalled()
  })

  it('returns ok:false when Firestore throws', async () => {
    getDocs.mockRejectedValue(new Error('Network error'))
    const result = await getConceptsBySlugs(['amor-fati'])
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Network error')
  })
})
