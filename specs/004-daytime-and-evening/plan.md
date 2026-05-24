# Daytime Logging + Evening Reflection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename the existing "Evening" concept-logging section to "Daytime", then build a real Evening Reflection section with two structured prompts (what went well / what could be better), each with a textarea and multi-concept tag picker.

**Architecture:** Task 1 is a pure rename/refactor — no behaviour changes, just file names, function names, and Firestore field names. Tasks 2–4 follow the same TDD + errors-as-values pattern already established by MorningRoutine and DaytimeLog: data function in `lib/dailyLog.js`, pure display component (`EveningPrompt`), orchestrating client component (`EveningReflection`). The save-state machine (`idle → dirty → saving → saved/error`) and `userModified` guard are copied from DaytimeLog — no new patterns introduced.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind v4, Firebase/Firestore client SDK, Vitest + React Testing Library

---

## File map

| File | Action | Responsibility |
|---|---|---|
| `components/EveningConceptEntry.jsx` | Rename → `DaytimeEntry.jsx` | (content unchanged) |
| `components/EveningReflection.jsx` | Rename → `DaytimeLog.jsx` | Update imports + heading |
| `tests/components/EveningConceptEntry.test.jsx` | Rename → `DaytimeEntry.test.jsx` | Update import |
| `lib/dailyLog.js` | Modify | Rename function + field names; add `saveEveningReflection` |
| `tests/lib/dailyLog.test.js` | Modify | Rename test block; add tests for `saveEveningReflection` |
| `components/EveningPrompt.jsx` | Create | Pure component: question, textarea, concept chips, picker |
| `tests/components/EveningPrompt.test.jsx` | Create | 6 component tests |
| `components/EveningReflection.jsx` | Create (new) | `'use client'` orchestrator for the two prompts |
| `app/page.js` | Modify | Import DaytimeLog + new EveningReflection; add to page |

---

## Task 1: Rename Evening → Daytime (pure refactor)

**Files:**
- Rename: `components/EveningConceptEntry.jsx` → `components/DaytimeEntry.jsx`
- Rename: `components/EveningReflection.jsx` → `components/DaytimeLog.jsx`
- Rename: `tests/components/EveningConceptEntry.test.jsx` → `tests/components/DaytimeEntry.test.jsx`
- Modify: `lib/dailyLog.js`
- Modify: `tests/lib/dailyLog.test.js`
- Modify: `app/page.js`

- [ ] **Step 1.1: Rename component files with git**

```bash
git mv components/EveningConceptEntry.jsx components/DaytimeEntry.jsx
git mv components/EveningReflection.jsx components/DaytimeLog.jsx
git mv tests/components/EveningConceptEntry.test.jsx tests/components/DaytimeEntry.test.jsx
```

- [ ] **Step 1.2: Update `components/DaytimeEntry.jsx`**

Change only the export name and JSDoc (no logic changes):

```jsx
/**
 * Single daytime log entry — concept name, comment textarea, and remove button.
 * @param {{ concept: {slug: string, name: string}, comment: string, onCommentChange: (comment: string) => void, onRemove: () => void }} props
 * @returns {JSX.Element}
 */
export default function DaytimeEntry({ concept, comment, onCommentChange, onRemove }) {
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

- [ ] **Step 1.3: Update `components/DaytimeLog.jsx`**

Replace the full file content (4 changes: import names, heading text, function name):

```jsx
'use client'

import { useState, useEffect, useRef } from 'react'
import { getConcepts } from '@/lib/concepts.js'
import { getTodayLog, saveDaytimeEntries } from '@/lib/dailyLog.js'
import DaytimeEntry from '@/components/DaytimeEntry.jsx'
import ErrorState from '@/components/ErrorState.jsx'

/**
 * Daytime logging section for the home page.
 * Loads existing entries on mount, lets the user add/edit/remove concept entries,
 * and auto-saves to Firestore with a 500 ms debounce.
 * @returns {JSX.Element}
 */
export default function DaytimeLog() {
  const [status, setStatus] = useState('loading') // 'loading' | 'error' | 'ready'
  const [concepts, setConcepts] = useState([])
  const [entries, setEntries] = useState([])       // [{ slug, comment }]
  const [errorMsg, setErrorMsg] = useState('')
  // 'idle' = not yet modified | 'dirty' = debounce pending | 'saving' = in flight | 'saved' | 'error'
  const [saveState, setSaveState] = useState('idle')
  const [saveError, setSaveError] = useState('')
  const userModified = useRef(false)               // true once user has made a change

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [logResult, conceptsResult] = await Promise.all([getTodayLog(), getConcepts()])
      if (cancelled) return
      if (!logResult.ok) { setErrorMsg(logResult.error); setStatus('error'); return }
      if (!conceptsResult.ok) { setErrorMsg(conceptsResult.error); setStatus('error'); return }
      setConcepts(conceptsResult.data)
      setEntries(logResult.data?.daytimeEntries ?? [])
      setStatus('ready')
    }
    load()
    return () => { cancelled = true }
  }, [])

  // Auto-save with 500 ms debounce. Cancels stale in-flight saves.
  useEffect(() => {
    if (status !== 'ready' || !userModified.current) return
    setSaveState('dirty')
    let cancelled = false
    const timer = setTimeout(async () => {
      setSaveState('saving')
      const result = await saveDaytimeEntries(entries)
      if (cancelled) return
      if (!result.ok) {
        setSaveError(result.error)
        setSaveState('error')
      } else {
        setSaveError('')
        setSaveState('saved')
      }
    }, 500)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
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
        <h2 className="text-xl font-semibold text-stone-900">Daytime</h2>
        {saveState === 'dirty' && <span className="text-xs text-stone-400">Unsaved…</span>}
        {saveState === 'saving' && <span className="text-xs text-stone-400">Saving…</span>}
        {saveState === 'saved' && (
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
            {saveState === 'error' && <ErrorState message={saveError} />}

            {!hasEntries && (
              <p className="py-2 text-center text-sm text-stone-400">
                Which concepts came up today?
              </p>
            )}

            {entries.map((entry, i) => {
              const concept = concepts.find(c => c.slug === entry.slug)
              if (!concept) return null
              return (
                <DaytimeEntry
                  key={entry.slug}
                  concept={concept}
                  comment={entry.comment}
                  onCommentChange={comment => updateComment(i, comment)}
                  onRemove={() => removeEntry(i)}
                />
              )
            })}

            {availableConcepts.length > 0 ? (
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
            ) : hasEntries ? (
              <p className="pt-1 text-center text-xs text-stone-400">All concepts added</p>
            ) : null}
          </div>
        )}
      </div>
    </section>
  )
}
```

- [ ] **Step 1.4: Update `tests/components/DaytimeEntry.test.jsx`**

Change only the import and describe label:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import DaytimeEntry from '@/components/DaytimeEntry.jsx'

const concept = { slug: 'amor-fati', name: 'Amor Fati' }

describe('DaytimeEntry', () => {
  it('renders the concept name', () => {
    render(
      <DaytimeEntry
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
      <DaytimeEntry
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
      <DaytimeEntry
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
      <DaytimeEntry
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

- [ ] **Step 1.5: Update `lib/dailyLog.js` — rename function and field names**

Find and replace `saveEveningEntries` → `saveDaytimeEntries`, `eveningEntries` → `daytimeEntries`, `eveningUpdatedAt` → `daytimeUpdatedAt` in the existing function. The updated function looks like:

```js
/**
 * Saves the daytime log entries for today.
 * Uses merge:true so morning fields are preserved even if no morning routine was done.
 * @param {{ slug: string, comment: string }[]} entries
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function saveDaytimeEntries(entries) {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    await setDoc(
      ref,
      { daytimeEntries: entries, daytimeUpdatedAt: serverTimestamp() },
      { merge: true }
    )
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
```

- [ ] **Step 1.6: Update `tests/lib/dailyLog.test.js` — rename import and assertions**

Change the import line and the `saveEveningEntries` describe block:

```js
// Change import line to:
import { getTodayLog, initTodayLog, completeMorning, saveDaytimeEntries, saveEveningReflection } from '@/lib/dailyLog.js'

// Replace the saveEveningEntries describe block with:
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
```

Note: `saveEveningReflection` is added to the import here so the file is ready for Task 2. It will fail to import until Task 2 is done — keep import but don't add tests yet; the existing mocks already include `setDoc`.

- [ ] **Step 1.7: Update `app/page.js`**

```jsx
import MorningRoutine from '@/components/MorningRoutine.jsx'
import DaytimeLog from '@/components/DaytimeLog.jsx'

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
        <DaytimeLog />
      </div>
    </main>
  )
}
```

(EveningReflection is wired in Task 5 once the component exists.)

- [ ] **Step 1.8: Run full test suite — confirm 32 tests pass**

```bash
npx vitest run
```

Expected: 32 tests pass across 5 test files (DaytimeEntry.test.jsx replaces EveningConceptEntry.test.jsx).

- [ ] **Step 1.9: Commit**

```bash
git add -A
git commit -m "refactor: rename Evening→Daytime components, function, and Firestore fields"
```

---

## Task 2: Add `saveEveningReflection` to `lib/dailyLog.js`

**Files:**
- Modify: `lib/dailyLog.js`
- Modify: `tests/lib/dailyLog.test.js`

- [ ] **Step 2.1: Add failing tests**

Append this describe block at the end of `tests/lib/dailyLog.test.js`:

```js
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
```

- [ ] **Step 2.2: Run tests — confirm 3 failures**

```bash
npx vitest run tests/lib/dailyLog.test.js
```

Expected: 3 new failures (`saveEveningReflection is not a function`), 10 existing passing.

- [ ] **Step 2.3: Implement `saveEveningReflection` in `lib/dailyLog.js`**

Append after `saveDaytimeEntries`:

```js
/**
 * Saves the evening reflection for today.
 * Uses merge:true so daytime and morning fields are preserved.
 * @param {{ wentWell: { text: string, concepts: string[] }, couldImprove: { text: string, concepts: string[] } }} reflection
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function saveEveningReflection(reflection) {
  try {
    const ref = doc(db, 'dailyLogs', todayId())
    await setDoc(
      ref,
      { eveningReflection: reflection, eveningUpdatedAt: serverTimestamp() },
      { merge: true }
    )
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
```

- [ ] **Step 2.4: Run tests — confirm all 13 pass**

```bash
npx vitest run tests/lib/dailyLog.test.js
```

Expected: 13 tests pass (10 existing + 3 new).

- [ ] **Step 2.5: Run full suite — confirm 35 passing**

```bash
npx vitest run
```

Expected: 35 tests pass.

- [ ] **Step 2.6: Commit**

```bash
git add lib/dailyLog.js tests/lib/dailyLog.test.js
git commit -m "feat: add saveEveningReflection to dailyLog"
```

---

## Task 3: Create `EveningPrompt` component with tests

**Files:**
- Create: `components/EveningPrompt.jsx`
- Create: `tests/components/EveningPrompt.test.jsx`

- [ ] **Step 3.1: Write the failing tests**

Create `tests/components/EveningPrompt.test.jsx`:

```jsx
import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import EveningPrompt from '@/components/EveningPrompt.jsx'

const allConcepts = [
  { slug: 'amor-fati', name: 'Amor Fati' },
  { slug: 'memento-mori', name: 'Memento Mori' },
  { slug: 'equanimity', name: 'Equanimity' },
]

describe('EveningPrompt', () => {
  it('renders the question', () => {
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={[]}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={vi.fn()}
        onRemoveConcept={vi.fn()}
      />
    )
    expect(screen.getByText('What did you do well today?')).toBeInTheDocument()
  })

  it('renders the current text in the textarea', () => {
    render(
      <EveningPrompt
        question="What did you do well today?"
        text="I stayed calm."
        concepts={[]}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={vi.fn()}
        onRemoveConcept={vi.fn()}
      />
    )
    expect(screen.getByDisplayValue('I stayed calm.')).toBeInTheDocument()
  })

  it('calls onTextChange when the textarea changes', () => {
    const onTextChange = vi.fn()
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={[]}
        allConcepts={allConcepts}
        onTextChange={onTextChange}
        onAddConcept={vi.fn()}
        onRemoveConcept={vi.fn()}
      />
    )
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'New reflection' } })
    expect(onTextChange).toHaveBeenCalledWith('New reflection')
  })

  it('renders a chip for each tagged concept', () => {
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={['amor-fati']}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={vi.fn()}
        onRemoveConcept={vi.fn()}
      />
    )
    expect(screen.getByText('Amor Fati')).toBeInTheDocument()
  })

  it('calls onRemoveConcept when a chip remove button is clicked', () => {
    const onRemoveConcept = vi.fn()
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={['amor-fati']}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={vi.fn()}
        onRemoveConcept={onRemoveConcept}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /remove amor fati/i }))
    expect(onRemoveConcept).toHaveBeenCalledWith('amor-fati')
  })

  it('calls onAddConcept when a concept is selected from the picker', () => {
    const onAddConcept = vi.fn()
    render(
      <EveningPrompt
        question="What did you do well today?"
        text=""
        concepts={[]}
        allConcepts={allConcepts}
        onTextChange={vi.fn()}
        onAddConcept={onAddConcept}
        onRemoveConcept={vi.fn()}
      />
    )
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'amor-fati' } })
    expect(onAddConcept).toHaveBeenCalledWith('amor-fati')
  })
})
```

- [ ] **Step 3.2: Run tests — confirm 6 failures**

```bash
npx vitest run tests/components/EveningPrompt.test.jsx
```

Expected: module-not-found error (component doesn't exist yet).

- [ ] **Step 3.3: Implement `components/EveningPrompt.jsx`**

```jsx
/**
 * One evening reflection prompt — question label, textarea, concept chips, and concept picker.
 * @param {{ question: string, text: string, concepts: string[], allConcepts: Array<{slug: string, name: string}>, onTextChange: (text: string) => void, onAddConcept: (slug: string) => void, onRemoveConcept: (slug: string) => void }} props
 * @returns {JSX.Element}
 */
export default function EveningPrompt({ question, text, concepts, allConcepts, onTextChange, onAddConcept, onRemoveConcept }) {
  const selectedSlugs = new Set(concepts)
  const available = allConcepts.filter(c => !selectedSlugs.has(c.slug))

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm space-y-3">
      <h3 className="text-base font-semibold text-stone-700">{question}</h3>
      <textarea
        value={text}
        onChange={e => onTextChange(e.target.value)}
        placeholder="Write your reflection…"
        rows={3}
        className="w-full resize-none rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
      />
      {concepts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {concepts.map(slug => {
            const concept = allConcepts.find(c => c.slug === slug)
            if (!concept) return null
            return (
              <span key={slug} className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-sm text-stone-700">
                {concept.name}
                <button
                  type="button"
                  onClick={() => onRemoveConcept(slug)}
                  aria-label={`Remove ${concept.name}`}
                  className="text-stone-400 hover:text-red-500 transition-colors"
                >
                  ×
                </button>
              </span>
            )
          })}
        </div>
      )}
      {available.length > 0 && (
        <select
          value=""
          onChange={e => { if (e.target.value) onAddConcept(e.target.value) }}
          className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
        >
          <option value="" disabled>+ Tag a concept…</option>
          {available.map(c => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      )}
    </div>
  )
}
```

- [ ] **Step 3.4: Run tests — confirm 6 pass**

```bash
npx vitest run tests/components/EveningPrompt.test.jsx
```

Expected: 6 tests pass.

- [ ] **Step 3.5: Run full suite — confirm 41 passing**

```bash
npx vitest run
```

Expected: 41 tests pass.

- [ ] **Step 3.6: Commit**

```bash
git add components/EveningPrompt.jsx tests/components/EveningPrompt.test.jsx
git commit -m "feat: add EveningPrompt component"
```

---

## Task 4: Create `EveningReflection` orchestrating component

**Files:**
- Create: `components/EveningReflection.jsx`

No new unit tests — orchestration follows identical pattern to `DaytimeLog` and will be verified in the browser in Task 5.

- [ ] **Step 4.1: Create `components/EveningReflection.jsx`**

```jsx
'use client'

import { useState, useEffect, useRef } from 'react'
import { getConcepts } from '@/lib/concepts.js'
import { getTodayLog, saveEveningReflection } from '@/lib/dailyLog.js'
import EveningPrompt from '@/components/EveningPrompt.jsx'
import ErrorState from '@/components/ErrorState.jsx'

const EMPTY_REFLECTION = {
  wentWell: { text: '', concepts: [] },
  couldImprove: { text: '', concepts: [] },
}

/**
 * Evening reflection section for the home page.
 * Two prompts — what went well and what could be better — each with a textarea and concept tags.
 * Auto-saves with a 500 ms debounce.
 * @returns {JSX.Element}
 */
export default function EveningReflection() {
  const [status, setStatus] = useState('loading') // 'loading' | 'error' | 'ready'
  const [concepts, setConcepts] = useState([])
  const [reflection, setReflection] = useState(EMPTY_REFLECTION)
  const [errorMsg, setErrorMsg] = useState('')
  const [saveState, setSaveState] = useState('idle') // 'idle' | 'dirty' | 'saving' | 'saved' | 'error'
  const [saveError, setSaveError] = useState('')
  const userModified = useRef(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [logResult, conceptsResult] = await Promise.all([getTodayLog(), getConcepts()])
      if (cancelled) return
      if (!logResult.ok) { setErrorMsg(logResult.error); setStatus('error'); return }
      if (!conceptsResult.ok) { setErrorMsg(conceptsResult.error); setStatus('error'); return }
      setConcepts(conceptsResult.data)
      setReflection(logResult.data?.eveningReflection ?? EMPTY_REFLECTION)
      setStatus('ready')
    }
    load()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (status !== 'ready' || !userModified.current) return
    setSaveState('dirty')
    let cancelled = false
    const timer = setTimeout(async () => {
      setSaveState('saving')
      const result = await saveEveningReflection(reflection)
      if (cancelled) return
      if (!result.ok) {
        setSaveError(result.error)
        setSaveState('error')
      } else {
        setSaveError('')
        setSaveState('saved')
      }
    }, 500)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [reflection, status])

  /**
   * @param {'wentWell'|'couldImprove'} key
   * @param {string} text
   */
  function updateText(key, text) {
    userModified.current = true
    setReflection(prev => ({ ...prev, [key]: { ...prev[key], text } }))
  }

  /**
   * @param {'wentWell'|'couldImprove'} key
   * @param {string} slug
   */
  function addConcept(key, slug) {
    userModified.current = true
    setReflection(prev => ({ ...prev, [key]: { ...prev[key], concepts: [...prev[key].concepts, slug] } }))
  }

  /**
   * @param {'wentWell'|'couldImprove'} key
   * @param {string} slug
   */
  function removeConcept(key, slug) {
    userModified.current = true
    setReflection(prev => ({
      ...prev,
      [key]: { ...prev[key], concepts: prev[key].concepts.filter(s => s !== slug) },
    }))
  }

  return (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-semibold text-stone-900">Evening</h2>
        {saveState === 'dirty' && <span className="text-xs text-stone-400">Unsaved…</span>}
        {saveState === 'saving' && <span className="text-xs text-stone-400">Saving…</span>}
        {saveState === 'saved' && <span className="text-sm text-green-700 font-medium">Saved ✓</span>}
      </div>

      <div className="mt-4">
        {status === 'loading' && (
          <div className="space-y-3">
            <div className="h-40 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-40 rounded-xl bg-stone-100 animate-pulse" />
          </div>
        )}

        {status === 'error' && <ErrorState message={errorMsg} />}

        {status === 'ready' && (
          <div className="space-y-4">
            {saveState === 'error' && <ErrorState message={saveError} />}
            <EveningPrompt
              question="What did you do well today?"
              text={reflection.wentWell.text}
              concepts={reflection.wentWell.concepts}
              allConcepts={concepts}
              onTextChange={text => updateText('wentWell', text)}
              onAddConcept={slug => addConcept('wentWell', slug)}
              onRemoveConcept={slug => removeConcept('wentWell', slug)}
            />
            <EveningPrompt
              question="What could you have done better?"
              text={reflection.couldImprove.text}
              concepts={reflection.couldImprove.concepts}
              allConcepts={concepts}
              onTextChange={text => updateText('couldImprove', text)}
              onAddConcept={slug => addConcept('couldImprove', slug)}
              onRemoveConcept={slug => removeConcept('couldImprove', slug)}
            />
          </div>
        )}
      </div>
    </section>
  )
}
```

- [ ] **Step 4.2: Run full suite — confirm still 41 passing**

```bash
npx vitest run
```

Expected: 41 tests pass.

- [ ] **Step 4.3: Commit**

```bash
git add components/EveningReflection.jsx
git commit -m "feat: add EveningReflection client component"
```

---

## Task 5: Wire into home page and verify in browser

**Files:**
- Modify: `app/page.js`

- [ ] **Step 5.1: Update `app/page.js`**

```jsx
import MorningRoutine from '@/components/MorningRoutine.jsx'
import DaytimeLog from '@/components/DaytimeLog.jsx'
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
        <DaytimeLog />
        <EveningReflection />
      </div>
    </main>
  )
}
```

- [ ] **Step 5.2: Start the dev server**

```bash
npm run dev
```

Open `http://localhost:3000`.

- [ ] **Step 5.3: Verify acceptance criteria in browser**

Check each item:

1. Page shows three sections: **Morning**, **Daytime**, **Evening** (in that order)
2. **Daytime** — same concept-picker behaviour as before the rename; heading reads "Daytime"
3. **Evening** — two prompt cards: "What did you do well today?" and "What could you have done better?"
4. Each Evening prompt has a textarea and a concept picker dropdown
5. Type in the "went well" textarea → "Unsaved…" appears, then "Saving…", then "Saved ✓" after ~1 second
6. Tag a concept to "went well" → triggers auto-save; tagged concept disappears from that prompt's picker
7. Tag the same concept to "could improve" → it is independently available there
8. Remove a concept chip → it reappears in the picker
9. Refresh → all text and concept tags restored
10. Firestore → check `dailyLogs/YYYY-MM-DD` has `daytimeEntries` (not `eveningEntries`) and `eveningReflection: { wentWell, couldImprove }`

- [ ] **Step 5.4: Run final test suite**

```bash
npx vitest run
```

Expected: 41 tests pass.

- [ ] **Step 5.5: Commit**

```bash
git add app/page.js
git commit -m "feat: wire DaytimeLog and EveningReflection into home page"
```
