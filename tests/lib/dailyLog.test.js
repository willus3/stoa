import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/firebase.js', () => ({ db: {} }))

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(() => 'mock-ref'),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
}))

import { getTodayLog, initTodayLog, completeMorning, saveDaytimeEntries, saveEveningReflection } from '@/lib/dailyLog.js'
import { getDoc, setDoc, updateDoc } from 'firebase/firestore'

beforeEach(() => vi.clearAllMocks())

describe('getTodayLog', () => {
  it('returns ok:true with data when the doc exists', async () => {
    getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        morningConcepts: ['amor-fati', 'memento-mori'],
        morningCompletedAt: null,
      }),
    })
    const result = await getTodayLog()
    expect(result.ok).toBe(true)
    expect(result.data.morningConcepts).toEqual(['amor-fati', 'memento-mori'])
  })

  it('returns ok:true with null when no doc exists for today', async () => {
    getDoc.mockResolvedValue({ exists: () => false })
    const result = await getTodayLog()
    expect(result.ok).toBe(true)
    expect(result.data).toBeNull()
  })

  it('returns ok:false when Firestore throws', async () => {
    getDoc.mockRejectedValue(new Error('Offline'))
    const result = await getTodayLog()
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Offline')
  })
})

describe('initTodayLog', () => {
  it('returns ok:true and calls setDoc with the two slugs', async () => {
    setDoc.mockResolvedValue(undefined)
    const result = await initTodayLog(['amor-fati', 'memento-mori'])
    expect(result.ok).toBe(true)
    expect(setDoc).toHaveBeenCalledWith(
      'mock-ref',
      { morningConcepts: ['amor-fati', 'memento-mori'], morningCompletedAt: null },
      { merge: true }
    )
  })

  it('returns ok:false when Firestore throws', async () => {
    setDoc.mockRejectedValue(new Error('Permission denied'))
    const result = await initTodayLog(['amor-fati', 'memento-mori'])
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Permission denied')
  })
})

describe('completeMorning', () => {
  it('returns ok:true and calls updateDoc with serverTimestamp', async () => {
    updateDoc.mockResolvedValue(undefined)
    const result = await completeMorning()
    expect(result.ok).toBe(true)
    expect(updateDoc).toHaveBeenCalledWith('mock-ref', {
      morningCompletedAt: 'SERVER_TIMESTAMP',
    })
  })

  it('returns ok:false when Firestore throws', async () => {
    updateDoc.mockRejectedValue(new Error('Network error'))
    const result = await completeMorning()
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Network error')
  })
})

describe('saveDaytimeEntries', () => {
  it('returns ok:true and calls setDoc with entries and serverTimestamp', async () => {
    setDoc.mockResolvedValue(undefined)
    const entries = [{ slug: 'amor-fati', comment: 'Thought about it.' }]
    const result = await saveDaytimeEntries(entries)
    expect(result.ok).toBe(true)
    expect(setDoc).toHaveBeenCalledWith(
      'mock-ref',
      { daytimeEntries: entries, daytimeUpdatedAt: 'SERVER_TIMESTAMP' },
      { merge: true }
    )
  })

  it('returns ok:true with an empty entries array', async () => {
    setDoc.mockResolvedValue(undefined)
    const result = await saveDaytimeEntries([])
    expect(result.ok).toBe(true)
    expect(setDoc).toHaveBeenCalledWith(
      'mock-ref',
      { daytimeEntries: [], daytimeUpdatedAt: 'SERVER_TIMESTAMP' },
      { merge: true }
    )
  })

  it('returns ok:false when Firestore throws', async () => {
    setDoc.mockRejectedValue(new Error('Permission denied'))
    const result = await saveDaytimeEntries([{ slug: 'amor-fati', comment: '' }])
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Permission denied')
  })
})

describe('saveEveningReflection', () => {
  it('returns ok:true and calls setDoc with reflection and serverTimestamp', async () => {
    setDoc.mockResolvedValue(undefined)
    const reflection = {
      wentWell: { text: 'Stayed calm.', concepts: ['equanimity'] },
      couldImprove: { text: 'Reacted too fast.', concepts: ['dichotomy-of-control'] },
    }
    const result = await saveEveningReflection(reflection)
    expect(result.ok).toBe(true)
    expect(setDoc).toHaveBeenCalledWith(
      'mock-ref',
      { eveningReflection: reflection, eveningUpdatedAt: 'SERVER_TIMESTAMP' },
      { merge: true }
    )
  })

  it('returns ok:true with empty reflection', async () => {
    setDoc.mockResolvedValue(undefined)
    const reflection = {
      wentWell: { text: '', concepts: [] },
      couldImprove: { text: '', concepts: [] },
    }
    const result = await saveEveningReflection(reflection)
    expect(result.ok).toBe(true)
  })

  it('returns ok:false when Firestore throws', async () => {
    setDoc.mockRejectedValue(new Error('Permission denied'))
    const reflection = { wentWell: { text: '', concepts: [] }, couldImprove: { text: '', concepts: [] } }
    const result = await saveEveningReflection(reflection)
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Permission denied')
  })
})
