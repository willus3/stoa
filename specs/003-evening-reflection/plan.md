# Evening Reflection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an Evening Reflection section to the home page where the user selects stoic concepts that came up during the day, writes a per-concept comment, and has their progress auto-saved to Firestore.

**Architecture:** Extend `lib/dailyLog.js` with a `saveEveningEntries` function that merges `eveningEntries` into the existing `dailyLogs/YYYY-MM-DD` document. Two new components: `EveningConceptEntry` (pure display — one concept + textarea + remove button) and `EveningReflection` (client orchestrator — loads state, debounces saves, drives the concept picker). The home page (`app/page.js`) adds `<EveningReflection />` below `<MorningRoutine />`.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind v4, Firebase/Firestore client SDK, Vitest + React Testing Library

---

## File map

| File | Action | Responsibility |
|---|---|---|
| `lib/dailyLog.js` | Modify | Add `saveEveningEntries(entries)` |
| `tests/lib/dailyLog.test.js` | Modify | Tests for `saveEveningEntries` |
| `components/EveningConceptEntry.jsx` | Create | Pure card: concept name, textarea, remove button |
| `tests/components/EveningConceptEntry.test.jsx` | Create | Component tests |
| `components/EveningReflection.jsx` | Create | `'use client'` orchestrator: load, debounce save, picker |
| `app/page.js` | Modify | Add `<EveningReflection />` below `<MorningRoutine />` |

---

## Task 1: Add `saveEveningEntries` to `lib/dailyLog.js`

**Files:**
- Modify: `lib/dailyLog.js`
- Modify: `tests/lib/dailyLog.test.js`

- [ ] **Step 1.1: Add the failing tests**

Open `tests/lib/dailyLog.test.js`. The file already imports `setDoc` from the mock. Add `saveEveningEntries` to the import at line 13, then append this describe block at the end of the file:

```js
// change line 13 to:
import { getTodayLog, initTodayLog, completeMorning, saveEveningEntries } from '@/lib/dailyLog.js'

// append at end of file:
describe('saveEveningEntries', () => {
  it('returns ok:true and calls setDoc with entries and serverTimestamp', async () => {
    setDoc.mockResolvedValue(undefined)
    const entries = [{ slug: 'amor-fati', comment: 'Thought about it.' }]
    const result = await saveEveningEntries(entries)
    expect(result.ok).toBe(true)
    expect(setDoc).toHaveBeenCalledWith(
      'mock-ref',
      { eveningEntries: entries, eveningUpdatedAt: 'SERVER_TIMESTAMP' },
      { merge: true }
    )
  })

  it('returns ok:true with an empty entries array', async () => {
    setDoc.mockResolvedValue(undefined)
    const result = await saveEveningEntries([])
    expect(result.ok).toBe(true)
    expect(setDoc).toHaveBeenCalledWith(
      'mock-ref',
      { eveningEntries: [], eveningUpdatedAt: 'SERVER_TIMESTAMP' },
      { merge: true }
    )
  })

  it('returns ok:false when Firestore throws', async () => {
    setDoc.mockRejectedValue(new Error('Permission denied'))
    const result = await saveEveningEntries([{ slug: 'amor-fati', comment: '' }])
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Permission denied')
  })
})
```

- [ ] **Step 1.2: Run tests — confirm 3 failures**

```bash
npx vitest run tests/lib/dailyLog.test.js
```

Expected: 3 failures mentioning `saveEveningEntries is not a function`.

- [ ] **Step 1.3: Implement `saveEveningEntries` in `lib/dailyLog.js`**

`lib/dailyLog.js` currently imports `doc, getDoc, setDoc, updateDoc, serverTimestamp`. `setDoc` is already imported. Append this function before the end of the file:

```js
/**
 * Saves the evening reflection entries for today.
 * Uses merge:true so morning fields are preserved.
 * @param {{ slug: string, comment: string }[]} entries
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function saveEveningEntries(entries) {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    await setDoc(
      ref,
      { eveningEntries: entries, eveningUpdatedAt: serverTimestamp() },
      { merge: true }
    )
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
```

- [ ] **Step 1.4: Run tests — confirm all pass**

```bash
npx vitest run tests/lib/dailyLog.test.js
```

Expected: all tests pass (previous 7 + new 3 = 10 total).

- [ ] **Step 1.5: Commit**

```bash
git add lib/dailyLog.js tests/lib/dailyLog.test.js
git commit -m "feat: add saveEveningEntries to dailyLog"
```

---

## Task 2: Create `EveningConceptEntry` component

**Files:**
- Create: `components/EveningConceptEntry.jsx`
- Create: `tests/components/EveningConceptEntry.test.jsx`

- [ ] **Step 2.1: Write the failing tests**

Create `tests/components/EveningConceptEntry.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import EveningConceptEntry from '@/components/EveningConceptEntry.jsx'

const concept = { slug: 'amor-fati', name: 'Amor Fati' }

describe('EveningConceptEntry', () => {
  it('renders the concept name', () => {
    render(
      <EveningConceptEntry
        concept={concept}
        comment=""
        onCommentChange={vi.fn()}
        onRemove={vi.fn()}
      />
    )
    expect(screen.getByText('Amor Fati')).toBeInTheDocument()
  })

  it('renders the current comment value in the textarea', () => {
    render(
      <EveningConceptEntry
        concept={concept}
        comment="A great lesson."
        onCommentChange={vi.fn()}
        onRemove={vi.fn()}
      />
    )
    expect(screen.getByDisplayValue('A great lesson.')).toBeInTheDocument()
  })

  it('calls onCommentChange with new value when textarea changes', () => {
    const onCommentChange = vi.fn()
    render(
      <EveningConceptEntry
        concept={concept}
        comment=""
        onCommentChange={onCommentChange}
        onRemove={vi.fn()}
      />
    )
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'New note' } })
    expect(onCommentChange).toHaveBeenCalledWith('New note')
  })

  it('calls onRemove when the remove button is clicked', () => {
    const onRemove = vi.fn()
    render(
      <EveningConceptEntry
        concept={concept}
        comment=""
        onCommentChange={vi.fn()}
        onRemove={onRemove}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /remove amor fati/i }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})
```

- [ ] **Step 2.2: Run tests — confirm 4 failures**

```bash
npx vitest run tests/components/EveningConceptEntry.test.jsx
```

Expected: 4 failures mentioning the module cannot be found.

- [ ] **Step 2.3: Implement `EveningConceptEntry`**

Create `components/EveningConceptEntry.jsx`:

```jsx
/**
 * Single evening reflection entry — concept name, comment textarea, and remove button.
 * @param {{ concept: {slug: string, name: string}, comment: string, onCommentChange: (comment: string) => void, onRemove: () => void }} props
 * @returns {JSX.Element}
 */
export default function EveningConceptEntry({ concept, comment, onCommentChange, onRemove }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-stone-900">{concept.name}</h3>
        <button
          onClick={onRemove}
          aria-label={`Remove ${concept.name}`}
          className="shrink-0 text-stone-400 hover:text-red-500 transition-colors text-xl leading-none"
        >
          ×
        </button>
      </div>
      <textarea
        value={comment}
        onChange={e => onCommentChange(e.target.value)}
        placeholder="What happened with this concept today?"
        rows={3}
        className="mt-3 w-full resize-none rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
      />
    </div>
  )
}
```

- [ ] **Step 2.4: Run tests — confirm all pass**

```bash
npx vitest run tests/components/EveningConceptEntry.test.jsx
```

Expected: 4 tests pass.

- [ ] **Step 2.5: Run full suite — confirm nothing broke**

```bash
npx vitest run
```

Expected: all tests pass (previous 25 + new 4 = 29 total).

- [ ] **Step 2.6: Commit**

```bash
git add components/EveningConceptEntry.jsx tests/components/EveningConceptEntry.test.jsx
git commit -m "feat: add EveningConceptEntry component"
```

---

## Task 3: Create `EveningReflection` orchestrating component

**Files:**
- Create: `components/EveningReflection.jsx`

No new unit tests for this component — the orchestration logic is covered by the data-layer tests and will be verified in the browser in Task 4. (Same rationale as `MorningRoutine`.)

- [ ] **Step 3.1: Create `components/EveningReflection.jsx`**

```jsx
'use client'

import { useState, useEffect, useRef } from 'react'
import { getConcepts } from '@/lib/concepts.js'
import { getTodayLog, saveEveningEntries } from '@/lib/dailyLog.js'
import EveningConceptEntry from '@/components/EveningConceptEntry.jsx'
import ErrorState from '@/components/ErrorState.jsx'

/**
 * Evening reflection section for the home page.
 * Loads existing entries on mount, lets the user add/edit/remove concept entries,
 * and auto-saves to Firestore with a 500 ms debounce.
 * @returns {JSX.Element}
 */
export default function EveningReflection() {
  const [status, setStatus] = useState('loading') // 'loading' | 'error' | 'ready'
  const [concepts, setConcepts] = useState([])
  const [entries, setEntries] = useState([])       // [{ slug, comment }]
  const [errorMsg, setErrorMsg] = useState('')
  const [saving, setSaving] = useState(false)
  const userModified = useRef(false)               // true once user has made a change

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [logResult, conceptsResult] = await Promise.all([getTodayLog(), getConcepts()])
      if (cancelled) return
      if (!logResult.ok) { setErrorMsg(logResult.error); setStatus('error'); return }
      if (!conceptsResult.ok) { setErrorMsg(conceptsResult.error); setStatus('error'); return }
      setConcepts(conceptsResult.data)
      setEntries(logResult.data?.eveningEntries ?? [])
      setStatus('ready')
    }
    load()
    return () => { cancelled = true }
  }, [])

  // Auto-save with 500 ms debounce. Only fires after the user has made at least one change
  // to avoid writing back data we just loaded.
  useEffect(() => {
    if (status !== 'ready' || !userModified.current) return
    const timer = setTimeout(async () => {
      setSaving(true)
      const result = await saveEveningEntries(entries)
      setSaving(false)
      if (!result.ok) { setErrorMsg(result.error); setStatus('error') }
    }, 500)
    return () => clearTimeout(timer)
  }, [entries, status])

  /** @param {string} slug */
  function addEntry(slug) {
    userModified.current = true
    setEntries(prev => [...prev, { slug, comment: '' }])
  }

  /**
   * @param {number} index
   * @param {string} comment
   */
  function updateComment(index, comment) {
    userModified.current = true
    setEntries(prev => prev.map((e, i) => (i === index ? { ...e, comment } : e)))
  }

  /** @param {number} index */
  function removeEntry(index) {
    userModified.current = true
    setEntries(prev => prev.filter((_, i) => i !== index))
  }

  const selectedSlugs = new Set(entries.map(e => e.slug))
  const availableConcepts = concepts.filter(c => !selectedSlugs.has(c.slug))
  const hasEntries = entries.length > 0

  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-semibold text-stone-900">Evening</h2>
        {saving && <span className="text-xs text-stone-400">Saving…</span>}
        {!saving && hasEntries && (
          <span className="text-sm text-green-700 font-medium">Saved ✓</span>
        )}
      </div>

      <div className="mt-4">
        {status === 'loading' && (
          <div className="h-24 rounded-xl bg-stone-100 animate-pulse" />
        )}

        {status === 'error' && <ErrorState message={errorMsg} />}

        {status === 'ready' && (
          <div className="space-y-3">
            {!hasEntries && (
              <p className="py-2 text-center text-sm text-stone-400">
                Which concepts came up today?
              </p>
            )}

            {entries.map((entry, i) => {
              const concept = concepts.find(c => c.slug === entry.slug)
              if (!concept) return null
              return (
                <EveningConceptEntry
                  key={entry.slug}
                  concept={concept}
                  comment={entry.comment}
                  onCommentChange={comment => updateComment(i, comment)}
                  onRemove={() => removeEntry(i)}
                />
              )
            })}

            {availableConcepts.length > 0 && (
              <div className="pt-1">
                <select
                  value=""
                  onChange={e => { if (e.target.value) addEntry(e.target.value) }}
                  className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                >
                  <option value="" disabled>+ Add a concept that came up today…</option>
                  {availableConcepts.map(c => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
```

- [ ] **Step 3.2: Run full suite — confirm still passing**

```bash
npx vitest run
```

Expected: 29 tests pass (no new tests for this file).

- [ ] **Step 3.3: Commit**

```bash
git add components/EveningReflection.jsx
git commit -m "feat: add EveningReflection client component"
```

---

## Task 4: Wire `EveningReflection` into the home page and verify in browser

**Files:**
- Modify: `app/page.js`

- [ ] **Step 4.1: Update `app/page.js`**

Replace the full contents of `app/page.js` with:

```jsx
import MorningRoutine from '@/components/MorningRoutine.jsx'
import EveningReflection from '@/components/EveningReflection.jsx'

export const metadata = {
  title: 'Stoa',
  description: 'A daily Stoicism practice companion.',
}

export default function HomePage() {
  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-stone-900">Today</h1>
      <p className="mt-1 text-sm text-stone-500">{dateLabel}</p>
      <div className="mt-8 space-y-10">
        <MorningRoutine />
        <EveningReflection />
      </div>
    </main>
  )
}
```

- [ ] **Step 4.2: Start the dev server**

```bash
npm run dev
```

Open `http://localhost:3000`.

- [ ] **Step 4.3: Verify acceptance criteria in the browser**

Check each item:

1. **Loading state** — page shows a pulsing skeleton under "Evening" while Firestore loads
2. **Empty state** — after load, shows "Which concepts came up today?" with the concept picker dropdown
3. **Add a concept** — select a concept from the dropdown; it appears as a card with an empty textarea. Dropdown no longer lists that concept.
4. **Add a second concept** — select another; both cards appear
5. **Auto-save** — wait ~1 second after selecting; "Saving…" then "Saved ✓" appears in the header
6. **Write a comment** — type in a textarea; "Saving…" appears 500 ms after you stop typing, then "Saved ✓"
7. **Remove a concept** — click × on a card; it disappears and triggers an auto-save
8. **Refresh** — reload the page; the same concepts and comments are restored
9. **Firestore doc** — check Firebase console → Firestore → `dailyLogs/YYYY-MM-DD`; confirm `eveningEntries` array and `eveningUpdatedAt` timestamp are present
10. **Morning section unaffected** — "Morning" section still shows two concept cards

- [ ] **Step 4.4: Run the full test suite one final time**

```bash
npx vitest run
```

Expected: 29 tests pass.

- [ ] **Step 4.5: Commit**

```bash
git add app/page.js
git commit -m "feat: wire EveningReflection into home page"
```
