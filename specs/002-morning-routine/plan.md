# Morning Routine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the home page placeholder with a morning routine section that surfaces two random stoic concepts each day, persists them all day in Firestore, and records completion with a timestamp.

**Architecture:** The home page renders a `MorningRoutine` Client Component (`'use client'`) that manages all async state with `useEffect`/`useState`. On first visit it fetches all concepts, picks 2 at random, and writes them to `dailyLogs/YYYY-MM-DD`. On return visits it reads the stored slugs and fetches just those two concepts. Completion writes a `morningCompletedAt` timestamp to the same doc. All Firestore logic lives in `lib/dailyLog.js`; the data access layer for concepts gains one new function (`getConceptsBySlugs`).

**Tech Stack:** Next.js 16 App Router, React 19 (`useState`/`useEffect`), Tailwind v4, Firebase/Firestore client SDK, Vitest + React Testing Library

---

## File Map

```
lib/
  concepts.js              - MODIFY: add getConceptsBySlugs(slugs)
  dailyLog.js              - CREATE: getTodayLog(), initTodayLog(slugs), completeMorning()
components/
  MorningConceptCard.jsx   - CREATE: concept card with optional done indicator
  MorningRoutine.jsx       - CREATE: 'use client' — orchestrates load/complete flow
app/
  page.js                  - MODIFY: replace placeholder with <MorningRoutine />
tests/
  lib/
    concepts.test.js       - MODIFY: add tests for getConceptsBySlugs
    dailyLog.test.js       - CREATE: unit tests for all three dailyLog functions
  components/
    MorningConceptCard.test.jsx - CREATE: render tests for done/not-done states
```

---

## Task 1: Add `getConceptsBySlugs` to `lib/concepts.js`

**Files:**
- Modify: `lib/concepts.js`
- Modify: `tests/lib/concepts.test.js`

- [ ] **Step 1.1: Add failing tests to `tests/lib/concepts.test.js`**

Open the file. The existing mock block at the top already mocks `firebase/firestore` with `collection`, `getDocs`, `query`, `where`. Add this import at the top with the other imports:

```js
import { getConcepts, getConceptBySlug, getConceptsBySlugs } from '@/lib/concepts.js'
```

Then add this `describe` block after the existing ones:

```js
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

  it('returns ok:false when Firestore throws', async () => {
    getDocs.mockRejectedValue(new Error('Network error'))
    const result = await getConceptsBySlugs(['amor-fati'])
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Network error')
  })
})
```

- [ ] **Step 1.2: Run tests — verify the 2 new tests fail**

```bash
cd ~/Dev/stoa && npm test 2>&1 | tail -8
```
Expected: 2 test files, 10 passed, 2 failed (the new getConceptsBySlugs tests)

- [ ] **Step 1.3: Add `getConceptsBySlugs` to `lib/concepts.js`**

Add this function at the bottom of the file, after `getConceptBySlug`:

```js
/**
 * Fetches concepts whose slugs are in the given array.
 * @param {string[]} slugs
 * @returns {Promise<{ok: boolean, data?: Array<Object>, error?: string}>}
 */
export async function getConceptsBySlugs(slugs) {
  try {
    const q = query(collection(db, 'concepts'), where('slug', 'in', slugs))
    const snapshot = await getDocs(q)
    const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
    return { ok: true, data }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
```

- [ ] **Step 1.4: Run tests — verify all 12 pass**

```bash
npm test 2>&1 | tail -6
```
Expected: 2 test files, 12 tests passed

- [ ] **Step 1.5: Commit**

```bash
git add lib/concepts.js tests/lib/concepts.test.js
git commit -m "feat: add getConceptsBySlugs to concepts data access layer"
```

---

## Task 2: Daily log data access layer with tests

**Files:**
- Create: `lib/dailyLog.js`
- Create: `tests/lib/dailyLog.test.js`

- [ ] **Step 2.1: Write failing tests — create `tests/lib/dailyLog.test.js`**

```js
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/firebase.js', () => ({ db: {} }))

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(() => 'mock-ref'),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
}))

import { getTodayLog, initTodayLog, completeMorning } from '@/lib/dailyLog.js'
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
```

- [ ] **Step 2.2: Run tests — verify the 7 new tests fail**

```bash
npm test 2>&1 | tail -8
```
Expected: 3 test files, 12 passed, 7 failed (dailyLog tests fail — module not found)

- [ ] **Step 2.3: Create `lib/dailyLog.js`**

```js
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase.js'

/** @returns {string} Today's date as YYYY-MM-DD */
function todayId() {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Fetches today's daily log document.
 * @returns {Promise<{ok: boolean, data?: Object|null, error?: string}>}
 */
export async function getTodayLog() {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    const snap = await getDoc(ref)
    return { ok: true, data: snap.exists() ? snap.data() : null }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Creates today's daily log with the two selected concept slugs.
 * Uses merge:true so future fields (daytime, evening) added by other features are preserved.
 * @param {[string, string]} slugs
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function initTodayLog(slugs) {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    await setDoc(ref, { morningConcepts: slugs, morningCompletedAt: null }, { merge: true })
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Records morning routine completion with a server-side timestamp.
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function completeMorning() {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    await updateDoc(ref, { morningCompletedAt: serverTimestamp() })
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
```

- [ ] **Step 2.4: Run tests — verify all 19 pass**

```bash
npm test 2>&1 | tail -6
```
Expected: 3 test files, 19 tests passed

- [ ] **Step 2.5: Commit**

```bash
git add lib/dailyLog.js tests/lib/dailyLog.test.js
git commit -m "feat: add daily log data access layer with unit tests"
```

---

## Task 3: MorningConceptCard component with tests

**Files:**
- Create: `components/MorningConceptCard.jsx`
- Create: `tests/components/MorningConceptCard.test.jsx`

- [ ] **Step 3.1: Write failing tests — create `tests/components/MorningConceptCard.test.jsx`**

```jsx
import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}))

import MorningConceptCard from '@/components/MorningConceptCard.jsx'

const concept = {
  slug: 'amor-fati',
  name: 'Amor Fati',
  summary: 'Love your fate.',
}

describe('MorningConceptCard', () => {
  it('renders the concept name', () => {
    render(<MorningConceptCard concept={concept} done={false} />)
    expect(screen.getByText('Amor Fati')).toBeInTheDocument()
  })

  it('renders the summary', () => {
    render(<MorningConceptCard concept={concept} done={false} />)
    expect(screen.getByText('Love your fate.')).toBeInTheDocument()
  })

  it('links to the concept detail page', () => {
    render(<MorningConceptCard concept={concept} done={false} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/concepts/amor-fati')
  })

  it('shows a done indicator when done is true', () => {
    render(<MorningConceptCard concept={concept} done={true} />)
    expect(screen.getByTestId('done-indicator')).toBeInTheDocument()
  })

  it('does not show done indicator when done is false', () => {
    render(<MorningConceptCard concept={concept} done={false} />)
    expect(screen.queryByTestId('done-indicator')).not.toBeInTheDocument()
  })
})
```

- [ ] **Step 3.2: Run tests — verify the 5 new tests fail**

```bash
npm test 2>&1 | tail -8
```
Expected: 4 test files, 19 passed, 5 failed (MorningConceptCard — module not found)

- [ ] **Step 3.3: Create `components/MorningConceptCard.jsx`**

```jsx
import Link from 'next/link'

/**
 * Morning routine concept card — shows name, summary, link, and optional done indicator.
 * @param {{ concept: { slug: string, name: string, summary: string }, done: boolean }} props
 */
export default function MorningConceptCard({ concept, done }) {
  const { slug, name, summary } = concept

  return (
    <div className="relative rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      {done && (
        <span
          data-testid="done-indicator"
          aria-label="Completed"
          className="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-green-700 text-sm font-semibold"
        >
          ✓
        </span>
      )}
      <Link href={`/concepts/${slug}`} className="block group">
        <h3
          className={`text-lg font-semibold transition-colors ${
            done ? 'text-stone-400' : 'text-stone-900 group-hover:text-amber-700'
          }`}
        >
          {name}
        </h3>
        <p className="mt-1.5 text-sm text-stone-500 leading-relaxed">{summary}</p>
      </Link>
    </div>
  )
}
```

- [ ] **Step 3.4: Run tests — verify all 24 pass**

```bash
npm test 2>&1 | tail -6
```
Expected: 4 test files, 24 tests passed

- [ ] **Step 3.5: Commit**

```bash
git add components/MorningConceptCard.jsx tests/components/MorningConceptCard.test.jsx
git commit -m "feat: add MorningConceptCard component with render tests"
```

---

## Task 4: MorningRoutine client component

**Files:**
- Create: `components/MorningRoutine.jsx`

Note: `MorningRoutine` is a stateful Client Component with multi-step async loading. Its logic is covered by the unit-tested data layer (Tasks 1–2) and the visual output by MorningConceptCard tests (Task 3). Integration is verified in the browser in Task 5.

- [ ] **Step 4.1: Create `components/MorningRoutine.jsx`**

```jsx
'use client'

import { useState, useEffect } from 'react'
import { getConcepts, getConceptsBySlugs } from '@/lib/concepts.js'
import { getTodayLog, initTodayLog, completeMorning } from '@/lib/dailyLog.js'
import MorningConceptCard from '@/components/MorningConceptCard.jsx'
import ErrorState from '@/components/ErrorState.jsx'

/**
 * Morning routine section for the home page.
 * Loads or initialises today's two concepts, then lets the user acknowledge them.
 */
export default function MorningRoutine() {
  const [status, setStatus] = useState('loading') // 'loading' | 'error' | 'ready' | 'completed'
  const [concepts, setConcepts] = useState([])
  const [errorMsg, setErrorMsg] = useState('')
  const [completing, setCompleting] = useState(false)

  useEffect(() => {
    async function load() {
      const logResult = await getTodayLog()
      if (!logResult.ok) {
        setErrorMsg(logResult.error)
        setStatus('error')
        return
      }

      if (logResult.data?.morningConcepts) {
        // Return visit — fetch the stored pair by slug
        const slugs = logResult.data.morningConcepts
        const conceptsResult = await getConceptsBySlugs(slugs)
        if (!conceptsResult.ok) {
          setErrorMsg(conceptsResult.error)
          setStatus('error')
          return
        }
        // Preserve the stored order
        const ordered = slugs
          .map(slug => conceptsResult.data.find(c => c.slug === slug))
          .filter(Boolean)
        setConcepts(ordered)
        setStatus(logResult.data.morningCompletedAt ? 'completed' : 'ready')
      } else {
        // First visit today — pick 2 random concepts
        const allResult = await getConcepts()
        if (!allResult.ok) {
          setErrorMsg(allResult.error)
          setStatus('error')
          return
        }
        const shuffled = [...allResult.data].sort(() => Math.random() - 0.5)
        const selected = shuffled.slice(0, 2)
        const slugs = selected.map(c => c.slug)
        const initResult = await initTodayLog(slugs)
        if (!initResult.ok) {
          setErrorMsg(initResult.error)
          setStatus('error')
          return
        }
        setConcepts(selected)
        setStatus('ready')
      }
    }
    load()
  }, [])

  async function handleComplete() {
    setCompleting(true)
    const result = await completeMorning()
    if (!result.ok) {
      setErrorMsg(result.error)
      setStatus('error')
      return
    }
    setStatus('completed')
    setCompleting(false)
  }

  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-semibold text-stone-900">Morning</h2>
        {status === 'completed' && (
          <span className="text-sm text-green-700 font-medium">Complete ✓</span>
        )}
      </div>

      <div className="mt-4">
        {status === 'loading' && (
          <div className="space-y-3">
            <div className="h-24 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-24 rounded-xl bg-stone-100 animate-pulse" />
          </div>
        )}

        {status === 'error' && <ErrorState message={errorMsg} />}

        {(status === 'ready' || status === 'completed') && (
          <div className="space-y-3">
            {concepts.map(concept => (
              <MorningConceptCard
                key={concept.slug}
                concept={concept}
                done={status === 'completed'}
              />
            ))}
          </div>
        )}
      </div>

      {status === 'ready' && (
        <div className="mt-5">
          <button
            onClick={handleComplete}
            disabled={completing}
            className="w-full rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50 transition-colors"
          >
            {completing ? 'Saving…' : "I've read these"}
          </button>
        </div>
      )}
    </section>
  )
}
```

- [ ] **Step 4.2: Run tests — confirm still 24 passing (no new tests for this component)**

```bash
npm test 2>&1 | tail -6
```
Expected: 4 test files, 24 tests passed

- [ ] **Step 4.3: Commit**

```bash
git add components/MorningRoutine.jsx
git commit -m "feat: add MorningRoutine client component"
```

---

## Task 5: Update home page and verify in browser

**Files:**
- Modify: `app/page.js`

- [ ] **Step 5.1: Update `app/page.js`**

Replace the entire file with:

```jsx
import MorningRoutine from '@/components/MorningRoutine.jsx'

export const metadata = {
  title: 'Stoa',
  description: 'A daily Stoicism practice companion.',
}

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-stone-900">Today</h1>
      <p className="mt-1 text-stone-500 text-sm">
        {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
      </p>

      <div className="mt-8">
        <MorningRoutine />
      </div>
    </main>
  )
}
```

- [ ] **Step 5.2: Start the dev server**

```bash
npm run dev
```

Open http://localhost:3000 and verify:

1. **First load:** Two concept cards appear (with a brief loading skeleton), button reads "I've read these"
2. **Click the button:** Cards show green checkmarks, button disappears, "Complete ✓" appears in the section header
3. **Refresh the page:** Same two concepts still shown, already in completed state
4. **Click a concept name:** Navigates to the full concept detail page at `/concepts/[slug]`
5. **Check Firebase console:** A document exists under `dailyLogs/YYYY-MM-DD` with `morningConcepts` (array of 2 slugs) and `morningCompletedAt` (timestamp)

Stop the server with Ctrl+C.

- [ ] **Step 5.3: Run full test suite**

```bash
npm test 2>&1 | tail -6
```
Expected: 4 test files, 24 tests passed

- [ ] **Step 5.4: Commit**

```bash
git add app/page.js
git commit -m "feat: morning routine on home page — two daily concepts with acknowledgement"
```

---

## Self-Review

**Spec coverage:**
- [x] Home page shows morning section with 2 random concepts → Tasks 4 + 5
- [x] Each card shows name, summary, links to `/concepts/[slug]` → Task 3 (MorningConceptCard)
- [x] Same two concepts all day → `dailyLogs/YYYY-MM-DD` persists them (Task 2 `initTodayLog`)
- [x] "I've read these" button → Task 4 `handleComplete`
- [x] Done indicators after completion → `done` prop on MorningConceptCard (Task 3)
- [x] Completion recorded in Firestore with timestamp → `completeMorning()` (Task 2)
- [x] New day = fresh pair → date-based doc ID in `todayId()` (Task 2)
- [x] Firestore failure → ErrorState component shown in all failure branches (Task 4)

**Placeholder scan:** No TBDs or "implement later" — all code blocks complete.

**Type consistency:** `getTodayLog` returns `{ ok, data: Object|null }`, `initTodayLog` takes `[string, string]`, `completeMorning` takes no args — consistent throughout Tasks 2 and 4. `getConceptsBySlugs` returns `{ ok, data: Array }` — consistent with existing `getConcepts` pattern.
