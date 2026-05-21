# Concept Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a read-only, browsable library of 14 core stoic concepts, each with a list card and a full detail page, backed by Firestore-seeded data.

**Architecture:** Next.js App Router Server Components fetch concept data directly from Firestore on the server side. A one-time seed script populates Firestore from a local data file. All UI is Tailwind-styled, responsive, and shows a clear error state on Firestore failure.

**Tech Stack:** Next.js 15 (App Router, JS), React 19, Tailwind CSS, Firebase/Firestore, Vitest + React Testing Library (unit), Playwright (E2E deferred)

---

## Prerequisites

Before starting Task 2, you need a Firebase project with Firestore enabled:
1. Go to [console.firebase.google.com](https://console.firebase.google.com) → create a project named `stoa`
2. Enable Firestore (start in **test mode** for now — you're the only user)
3. Go to Project Settings → General → Your apps → Add web app → copy the config object

You'll paste those values into `.env.local` in Task 2.

---

## File Map

```
stoa/
  app/
    layout.js                    - Root layout: global nav, Tailwind font, metadata
    page.js                      - Home page: brief intro + link to /concepts
    globals.css                  - Tailwind directives
    concepts/
      page.js                    - /concepts: Server Component, lists all concepts
      [slug]/
        page.js                  - /concepts/[slug]: Server Component, concept detail
  components/
    ConceptCard.js               - Card: name, summary, philosopher badge, link
    ErrorState.js                - Reusable inline error message component
  lib/
    firebase.js                  - Firebase app init (singleton), exports db
    concepts.js                  - getConcepts() and getConceptBySlug(slug)
  data/
    concepts.js                  - Source of truth: array of 14 concept objects
  scripts/
    seed-concepts.js             - One-time Node script: writes data/concepts.js → Firestore
  tests/
    setup.js                     - @testing-library/jest-dom import
    lib/
      concepts.test.js           - Unit tests for getConcepts and getConceptBySlug
    components/
      ConceptCard.test.jsx       - Render tests for ConceptCard
  vitest.config.js               - Vitest config: jsdom, React plugin, @/ alias
  .env.local                     - Firebase secrets (NOT committed — in .gitignore)
  .env.example                   - Documented env var names (committed)
```

---

## Task 1: Bootstrap Next.js and install dependencies

**Files:**
- Create: entire Next.js scaffold via `create-next-app`
- Create: `vitest.config.js`
- Create: `tests/setup.js`
- Modify: `package.json` (add test script)

- [ ] **Step 1.1: Scaffold Next.js inside the existing directory**

```bash
cd ~/Dev/stoa
npx create-next-app@latest . --app --tailwind --eslint --js --no-src-dir --import-alias "@/*"
```

When prompted "The directory is not empty. Continue?" → answer **Yes**.
When prompted about Turbopack → answer **No**.

After scaffold, verify it starts:
```bash
npm run dev
```
Expected: server starts on http://localhost:3000. Stop it with Ctrl+C.

- [ ] **Step 1.2: Install test dependencies**

```bash
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```

- [ ] **Step 1.3: Install Firebase client SDK**

```bash
npm install firebase
```

- [ ] **Step 1.4: Create `vitest.config.js`**

```js
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
```

- [ ] **Step 1.5: Create `tests/setup.js`**

```js
import '@testing-library/jest-dom'
```

- [ ] **Step 1.6: Add test script to `package.json`**

Open `package.json`. Find the `"scripts"` block and add:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 1.7: Verify Vitest runs**

```bash
npm test
```
Expected: `No test files found` (no tests yet) — that is OK, it should not error.

- [ ] **Step 1.8: Commit**

```bash
git add -A
git commit -m "chore: bootstrap Next.js with Tailwind, Vitest, and Firebase SDK"
```

---

## Task 2: Firebase configuration

**Files:**
- Create: `lib/firebase.js`
- Create: `.env.local` (not committed)
- Modify: `.env.example`

- [ ] **Step 2.1: Create `.env.local` with your Firebase config**

Create the file (do not commit it — it is already in `.gitignore`):
```
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

Paste the values from your Firebase console config object.

- [ ] **Step 2.2: Verify `.env.example` exists and has the right keys**

Check if `.env.example` exists. If so, add these lines (keep existing content):
```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

If `.env.example` does not exist, create it with those lines.

- [ ] **Step 2.3: Create `lib/firebase.js`**

```js
import { initializeApp, getApps } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]

/** @type {import('firebase/firestore').Firestore} */
export const db = getFirestore(app)
```

- [ ] **Step 2.4: Commit**

```bash
git add lib/firebase.js .env.example
git commit -m "chore: configure Firebase and Firestore client"
```

---

## Task 3: Concept seed data

**Files:**
- Create: `data/concepts.js`

- [ ] **Step 3.1: Create `data/concepts.js`**

```js
/** @type {Array<{slug: string, name: string, summary: string, explanation: string, philosopher: string, dailyLoop: 'morning'|'daytime'|'evening'|'any', relatedPractices: string[]}>} */
export const concepts = [
  {
    slug: 'dichotomy-of-control',
    name: 'Dichotomy of Control',
    summary: 'Only your judgments and actions are truly yours — everything else lies outside your control.',
    explanation: `Epictetus, who began his life as a slave, built his philosophy on a single foundational distinction: some things are "up to us" and some things are not. Up to us are our opinions, desires, aversions, and actions. Not up to us are our bodies, reputations, positions, and results.\n\nThis isn't fatalism. It doesn't mean outcomes don't matter — it means your energy and concern should go entirely toward what you can influence: your effort, your character, your response. Everything else, you accept.\n\nPracticed daily, this cuts anxiety at its root. When you stop demanding that the world cooperate, you gain a kind of freedom that no circumstance can revoke.`,
    philosopher: 'Epictetus',
    dailyLoop: 'morning',
    relatedPractices: ['Morning intention setting', 'Journaling', 'Pause before reacting'],
  },
  {
    slug: 'memento-mori',
    name: 'Memento Mori',
    summary: 'Remember that you will die — use that awareness to live with intention.',
    explanation: `Memento mori — Latin for "remember you will die" — was not a morbid obsession for the Stoics. It was a clarifying tool. Marcus Aurelius, one of the most powerful men in the ancient world, meditated on death regularly precisely because it stripped away the trivial and kept the important in view.\n\nWhen you hold your mortality lightly in mind, complaints shrink. Grudges lose their grip. The petty urgencies that fill most days reveal themselves as noise. What remains is what actually matters: how you're spending your time and whether you're being the person you intend to be.\n\nA brief morning reflection — "this day will not come again" — is enough to shift the texture of how you meet it.`,
    philosopher: 'Marcus Aurelius',
    dailyLoop: 'morning',
    relatedPractices: ['Morning reflection', 'Gratitude practice', 'Negative visualization'],
  },
  {
    slug: 'amor-fati',
    name: 'Amor Fati',
    summary: 'Love your fate — not merely accept what happens, but embrace it as exactly what should be.',
    explanation: `Amor fati, the love of fate, goes beyond resignation. The Stoic position is not "I have no choice but to accept this" but rather "I choose to love this, because it is what is." Marcus Aurelius put it plainly: "Accept the things to which fate binds you."\n\nThis doesn't mean approving of injustice or pretending hardship is pleasant. It means recognizing that what has happened cannot be changed, and spending your energy fighting that reality is waste. More than that — it means looking for what each circumstance is offering you. Every obstacle is training. Every loss is impermanence made visible.\n\nIn the evening, reviewing the day through amor fati asks: what happened that I resisted, and what would it look like to have loved it?`,
    philosopher: 'Marcus Aurelius',
    dailyLoop: 'evening',
    relatedPractices: ['Evening reflection', 'Journaling', 'Obstacle reframing'],
  },
  {
    slug: 'premeditatio-malorum',
    name: 'Negative Visualization',
    summary: 'Mentally rehearse adversity before it arrives so hardship loses its power to destabilize you.',
    explanation: `Premeditatio malorum — the premeditation of evils — sounds pessimistic but functions as the opposite. Seneca practiced it methodically: before each day, he would briefly imagine what could go wrong. Not to spiral into anxiety, but to prepare the mind and, paradoxically, to appreciate what he still had.\n\nBy imagining a bad outcome in advance, two things happen. First, if it occurs, you're not blindsided — you've already thought through your response. Second, when it doesn't occur, you notice and feel grateful rather than taking the day for granted.\n\nA morning negative visualization should be brief — two or three minutes, not a rumination session. What could go wrong today? How would you respond? Then let it go and engage with the day.`,
    philosopher: 'Seneca',
    dailyLoop: 'morning',
    relatedPractices: ['Morning preparation', 'Journaling', 'Obstacle anticipation'],
  },
  {
    slug: 'view-from-above',
    name: 'The View from Above',
    summary: 'Zoom out to see your troubles in cosmic perspective — from a height, most anxieties reveal themselves as small.',
    explanation: `Marcus Aurelius described this practice: imagine yourself rising above your immediate situation, above the city, above the continent, above the earth itself, until your problem is a speck in an incomprehensibly vast universe. This is not escape — it is proportion.\n\nThe view from above doesn't tell you your problems don't matter. It tells you they are not as absolute as they feel in the moment. Your argument, your embarrassment, your setback — these are real, but they are also temporary and local in a way the bird's-eye view makes undeniable.\n\nThis is useful mid-day when you're caught in a spiral, or when a situation feels overwhelming. A moment of deliberate perspective shift often restores the ability to act calmly.`,
    philosopher: 'Marcus Aurelius',
    dailyLoop: 'any',
    relatedPractices: ['Perspective meditation', 'Pause before reacting', 'Journaling'],
  },
  {
    slug: 'sympatheia',
    name: 'Sympatheia',
    summary: 'All things are interconnected — your actions ripple outward through the whole, and the whole flows through you.',
    explanation: `The Stoics believed the cosmos is a single, rational, living whole — and that every part participates in every other. Sympatheia is the word for this mutual affection and connection. Marcus Aurelius returned to it often: "What injures the hive injures the bee."\n\nIn practice, sympatheia is a check on self-centeredness. When you're tempted to act purely in self-interest, or to treat others as obstacles, sympatheia asks: what is the effect of this on the whole? How does this ripple?\n\nIt also grounds compassion. People who do wrong are part of the same whole as you. They act from ignorance, not evil. This doesn't excuse harm, but it reframes how you respond to it — with firmness, not contempt.`,
    philosopher: 'Marcus Aurelius',
    dailyLoop: 'any',
    relatedPractices: ['Role ethics', 'Compassion practice', 'Journaling'],
  },
  {
    slug: 'virtue-as-highest-good',
    name: 'Virtue as the Highest Good',
    summary: 'External goods — wealth, health, reputation — are indifferent; only virtue is truly and unconditionally good.',
    explanation: `The Stoics drew a sharp line: some things are genuinely good, some are genuinely bad, and most things are indifferent. Good: wisdom, justice, courage, temperance. Bad: their opposites. Everything else — health, money, reputation, pleasure — is "preferred indifferent." Worth pursuing, but not at the cost of virtue, and not something to be devastated by losing.\n\nThis is a radical claim. It means the virtuous person who loses everything is still in possession of the only thing that truly matters. It means success measured by external results is the wrong metric.\n\nIn practice, it raises a daily question: am I pursuing the preferred indifferents (which is fine) while keeping virtue as the actual goal? Or have I made health, approval, or comfort the real aim and let virtue become decoration?`,
    philosopher: 'Epictetus',
    dailyLoop: 'morning',
    relatedPractices: ['Morning intention', 'Self-examination', 'The four stoic virtues'],
  },
  {
    slug: 'four-stoic-virtues',
    name: 'The Four Stoic Virtues',
    summary: 'Wisdom, Justice, Courage, and Temperance — the four complete virtues that together constitute a good human life.',
    explanation: `The Stoics inherited the four cardinal virtues from Plato and made them central to their ethics. Wisdom (sophia) is the ability to see clearly and judge well — the foundation of all other virtues. Justice (dikaiosyne) is acting rightly in relation to others, fulfilling your duties, contributing to the common good. Courage (andreia) is acting correctly even when it is difficult or frightening. Temperance (sophrosyne) is moderation and self-control — not excess, not deficiency.\n\nThese four are not separate virtues so much as four aspects of a single thing: living well. A person with genuine wisdom will be just, courageous, and temperate. They form a unity.\n\nA useful morning practice is to name which virtue you most need to exercise today. Is this a day that calls for courage? For patience? For paying closer attention before judging?`,
    philosopher: 'Various',
    dailyLoop: 'morning',
    relatedPractices: ['Morning intention', 'Virtue as highest good', 'Role ethics'],
  },
  {
    slug: 'living-according-to-nature',
    name: 'Living According to Nature',
    summary: 'Act in harmony with your rational nature and your role in the larger order of things.',
    explanation: `The Stoic injunction to "live according to nature" is easy to misread. It doesn't mean going back to nature or following impulses. It means living in accordance with what is distinctly human: reason. Animals live according to appetite. Humans, given reason, are called to live according to it.\n\nIt also means accepting your place in the larger whole. Zeno, the founder of Stoicism, taught that the rational order permeates everything. To live according to nature is to align yourself with that rational order rather than fight it — to say yes to what reason shows you, and to accept what you cannot change.\n\nPractically: this concept asks whether your daily actions flow from reason and virtue, or from habit, impulse, and conditioning.`,
    philosopher: 'Zeno of Citium',
    dailyLoop: 'any',
    relatedPractices: ['Role ethics', 'Present moment focus', 'Virtue as highest good'],
  },
  {
    slug: 'present-moment-focus',
    name: 'Present Moment Focus',
    summary: 'The past is gone and the future uncertain — only this moment is yours to act in.',
    explanation: `Marcus Aurelius was plagued by anxiety about the future and regret about the past — the same currents that pull most people out of the present moment. His antidote was to return, again and again, to the present: "Confine yourself to the present."\n\nThis isn't about ignoring the future or forgetting the past. It's about recognizing that all action happens in the present. The future is shaped by what you do now. The past is only useful insofar as it informs how you act now. Everything else is waste.\n\nA simple practice: when you notice your mind pulling toward future worry or past regret, name it ("planning," "replaying") and return to the task in front of you. This can be done dozens of times a day. Each return is the practice.`,
    philosopher: 'Marcus Aurelius',
    dailyLoop: 'any',
    relatedPractices: ['Mindful awareness', 'Journaling', 'The inner citadel'],
  },
  {
    slug: 'inner-citadel',
    name: 'The Inner Citadel',
    summary: 'Your mind is a fortress that no external force can breach unless you open the gates yourself.',
    explanation: `Marcus Aurelius described the mind — the hegemonikon, or ruling faculty — as a citadel that cannot be taken by force. Only you can surrender it. Whatever happens outside: illness, insult, failure, loss — none of it can touch the quality of your thinking and willing unless you allow it.\n\nThis is both a protection and a responsibility. Protection: no external circumstance can make you miserable without your cooperation. Responsibility: your suffering is, to a significant degree, something you participate in generating.\n\nThe inner citadel is built through practice: repeatedly noticing when an impression or event is pulling you toward reaction, and choosing to pause and examine it before responding. The pause is the citadel gate.`,
    philosopher: 'Marcus Aurelius',
    dailyLoop: 'any',
    relatedPractices: ['Pause before reacting', 'Dichotomy of control', 'Present moment focus'],
  },
  {
    slug: 'journaling',
    name: 'Journaling and Self-Examination',
    summary: 'Daily written reflection sharpens self-awareness and measures progress toward virtue.',
    explanation: `Marcus Aurelius left us the Meditations — a private journal never intended for publication. Seneca wrote letters to himself. The practice of daily written self-examination was not optional for the Stoics; it was the mechanism by which philosophy became lived reality.\n\nThe Stoic journal is not a diary of events. It's an examination: Where did I act well today? Where did I fall short? What pulled me away from virtue? What did I resist that I should have accepted? What do I need to carry forward?\n\nEpictetus recommended a nightly review: "Don't let sleep overtake your weary eyes before you've reviewed each action of the day." The point is not guilt. The point is calibration — using each day as data to improve the next.`,
    philosopher: 'Marcus Aurelius',
    dailyLoop: 'evening',
    relatedPractices: ['Evening reflection', 'Amor fati', 'Self-examination'],
  },
  {
    slug: 'role-ethics',
    name: 'Role Ethics',
    summary: 'You play many roles — parent, friend, citizen — and virtue means fulfilling each one well.',
    explanation: `Epictetus taught that we each play multiple roles simultaneously: a role given by nature (rational being, part of humanity) and roles we've taken on voluntarily (colleague, parent, friend, citizen). Each role comes with duties. Virtue, in practice, often just means: do your role well.\n\nThis is a practical frame for abstract ethics. When you're unsure what virtue requires, ask: what does this situation ask of me in my role? As a friend, what is called for? As a colleague? The answer is often clear.\n\nRole ethics also checks against self-abandonment: if you neglect your role as a friend to protect your image, you're not actually virtuous — you're performing virtue while failing at it. The roles are the test.`,
    philosopher: 'Epictetus',
    dailyLoop: 'morning',
    relatedPractices: ['Morning intention', 'Sympatheia', 'Four stoic virtues'],
  },
  {
    slug: 'impermanence',
    name: 'Impermanence',
    summary: 'Nothing endures — people, possessions, emotions, even empires. Clarity comes from accepting this fully.',
    explanation: `Marcus Aurelius wrote: "Time is a river of vanishing moments, and its current is swift." The Stoics were deeply influenced by Heraclitean flux — the idea that all things are in constant change. Nothing stays. Every pleasure, every pain, every relationship, every achievement will pass.\n\nThis could be paralyzing. The Stoic insight is that it's liberating. When you stop trying to hold onto what must change, you can engage with it fully while it's here. Impermanence is the argument for presence, for appreciation, for not wasting what you have by worrying about losing it.\n\nCombined with amor fati and memento mori, impermanence forms the Stoic's honest reckoning with reality: things end, you will die, and this is not a problem to solve but a truth to inhabit.`,
    philosopher: 'Marcus Aurelius',
    dailyLoop: 'any',
    relatedPractices: ['Memento mori', 'Amor fati', 'Negative visualization'],
  },
]
```

- [ ] **Step 3.2: Commit**

```bash
git add data/concepts.js
git commit -m "feat: add stoic concept seed data (14 concepts)"
```

---

## Task 4: Data access layer with tests

**Files:**
- Create: `lib/concepts.js`
- Create: `tests/lib/concepts.test.js`

- [ ] **Step 4.1: Write the failing tests first**

Create `tests/lib/concepts.test.js`:

```js
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/firebase.js', () => ({ db: {} }))

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  getDocs: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
}))

import { getConcepts, getConceptBySlug } from '@/lib/concepts.js'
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
```

- [ ] **Step 4.2: Run tests — verify they fail**

```bash
npm test
```
Expected: FAIL — `Cannot find module '@/lib/concepts.js'`

- [ ] **Step 4.3: Create `lib/concepts.js`**

```js
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '@/lib/firebase.js'

/**
 * Fetches all stoic concepts from Firestore.
 * @returns {Promise<{ok: boolean, data?: Array<Object>, error?: string}>}
 */
export async function getConcepts() {
  try {
    const snapshot = await getDocs(collection(db, 'concepts'))
    const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
    return { ok: true, data }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

/**
 * Fetches a single concept by its slug.
 * @param {string} slug - The URL-safe concept identifier
 * @returns {Promise<{ok: boolean, data?: Object, error?: string}>}
 */
export async function getConceptBySlug(slug) {
  try {
    const q = query(collection(db, 'concepts'), where('slug', '==', slug))
    const snapshot = await getDocs(q)
    if (snapshot.empty) return { ok: false, error: 'Concept not found' }
    const d = snapshot.docs[0]
    return { ok: true, data: { id: d.id, ...d.data() } }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
```

- [ ] **Step 4.4: Run tests — verify they pass**

```bash
npm test
```
Expected: 5 tests pass (2 for getConcepts, 3 for getConceptBySlug)

- [ ] **Step 4.5: Commit**

```bash
git add lib/concepts.js tests/lib/concepts.test.js tests/setup.js vitest.config.js
git commit -m "feat: add concepts data access layer with Vitest unit tests"
```

---

## Task 5: ConceptCard component with tests

**Files:**
- Create: `components/ConceptCard.js`
- Create: `tests/components/ConceptCard.test.jsx`

- [ ] **Step 5.1: Write the failing tests**

Create `tests/components/ConceptCard.test.jsx`:

```jsx
import { render, screen } from '@testing-library/react'
import ConceptCard from '@/components/ConceptCard.js'

const concept = {
  id: '1',
  slug: 'dichotomy-of-control',
  name: 'Dichotomy of Control',
  summary: 'Only your judgments and actions are truly yours.',
  philosopher: 'Epictetus',
  dailyLoop: 'morning',
}

describe('ConceptCard', () => {
  it('renders the concept name', () => {
    render(<ConceptCard concept={concept} />)
    expect(screen.getByText('Dichotomy of Control')).toBeInTheDocument()
  })

  it('renders the one-line summary', () => {
    render(<ConceptCard concept={concept} />)
    expect(screen.getByText('Only your judgments and actions are truly yours.')).toBeInTheDocument()
  })

  it('renders the philosopher name', () => {
    render(<ConceptCard concept={concept} />)
    expect(screen.getByText('Epictetus')).toBeInTheDocument()
  })

  it('links to the concept detail page', () => {
    render(<ConceptCard concept={concept} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/concepts/dichotomy-of-control')
  })

  it('displays the daily loop badge', () => {
    render(<ConceptCard concept={concept} />)
    expect(screen.getByText('morning')).toBeInTheDocument()
  })
})
```

- [ ] **Step 5.2: Run tests — verify they fail**

```bash
npm test
```
Expected: FAIL — `Cannot find module '@/components/ConceptCard.js'`

- [ ] **Step 5.3: Create `components/ConceptCard.js`**

```jsx
import Link from 'next/link'

const loopColors = {
  morning: 'bg-amber-100 text-amber-800',
  daytime: 'bg-sky-100 text-sky-800',
  evening: 'bg-indigo-100 text-indigo-800',
  any: 'bg-stone-100 text-stone-700',
}

/**
 * Card displayed in the /concepts list for a single stoic concept.
 * @param {{ concept: { slug: string, name: string, summary: string, philosopher: string, dailyLoop: string } }} props
 */
export default function ConceptCard({ concept }) {
  const { slug, name, summary, philosopher, dailyLoop } = concept
  const badgeClass = loopColors[dailyLoop] ?? loopColors.any

  return (
    <Link href={`/concepts/${slug}`} className="block group">
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition hover:shadow-md hover:border-stone-300">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-stone-900 group-hover:text-amber-700 transition">
            {name}
          </h2>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}>
            {dailyLoop}
          </span>
        </div>
        <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">{summary}</p>
        <p className="mt-3 text-xs text-stone-400">{philosopher}</p>
      </div>
    </Link>
  )
}
```

- [ ] **Step 5.4: Run tests — verify they pass**

```bash
npm test
```
Expected: all 5 ConceptCard tests pass plus the 5 from Task 4 (10 total)

- [ ] **Step 5.5: Commit**

```bash
git add components/ConceptCard.js tests/components/ConceptCard.test.jsx
git commit -m "feat: add ConceptCard component with render tests"
```

---

## Task 6: ErrorState component

**Files:**
- Create: `components/ErrorState.js`

- [ ] **Step 6.1: Create `components/ErrorState.js`**

```jsx
/**
 * Inline error state shown when a data fetch fails.
 * @param {{ message: string }} props
 */
export default function ErrorState({ message }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
      <p className="font-medium">Something went wrong</p>
      <p className="mt-1 text-red-600">{message}</p>
    </div>
  )
}
```

- [ ] **Step 6.2: Commit**

```bash
git add components/ErrorState.js
git commit -m "feat: add reusable ErrorState component"
```

---

## Task 7: Concepts list page

**Files:**
- Create: `app/concepts/page.js`

- [ ] **Step 7.1: Create `app/concepts/page.js`**

```jsx
import { getConcepts } from '@/lib/concepts.js'
import ConceptCard from '@/components/ConceptCard.js'
import ErrorState from '@/components/ErrorState.js'

export const metadata = {
  title: 'Stoic Concepts | Stoa',
  description: 'The core principles of Stoicism and how they connect to daily practice.',
}

export default async function ConceptsPage() {
  const result = await getConcepts()

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-stone-900">Stoic Concepts</h1>
      <p className="mt-2 text-stone-500">
        The principles that underpin daily Stoic practice — each one a lens for living well.
      </p>

      <div className="mt-8">
        {!result.ok ? (
          <ErrorState message={result.error} />
        ) : (
          <ul className="flex flex-col gap-4">
            {result.data.map(concept => (
              <li key={concept.id}>
                <ConceptCard concept={concept} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
```

- [ ] **Step 7.2: Verify it renders**

```bash
npm run dev
```
Open http://localhost:3000/concepts in your browser.

Expected: list of concepts renders (once Firestore is seeded in Task 9). Before seeding, the page should show an error state or an empty list — confirm it does not crash.

Stop with Ctrl+C.

- [ ] **Step 7.3: Commit**

```bash
git add app/concepts/page.js
git commit -m "feat: add /concepts list page"
```

---

## Task 8: Concept detail page

**Files:**
- Create: `app/concepts/[slug]/page.js`

- [ ] **Step 8.1: Create `app/concepts/[slug]/page.js`**

```jsx
import { getConceptBySlug, getConcepts } from '@/lib/concepts.js'
import ErrorState from '@/components/ErrorState.js'
import Link from 'next/link'

const loopDescriptions = {
  morning: 'Best practiced in the morning',
  daytime: 'Apply throughout the day',
  evening: 'Best reflected on in the evening',
  any: 'Applicable at any point in the day',
}

const loopColors = {
  morning: 'bg-amber-100 text-amber-800',
  daytime: 'bg-sky-100 text-sky-800',
  evening: 'bg-indigo-100 text-indigo-800',
  any: 'bg-stone-100 text-stone-700',
}

/**
 * Generate static params from seeded concept slugs.
 * Falls back to empty array if Firestore is unavailable at build time.
 */
export async function generateStaticParams() {
  const result = await getConcepts()
  if (!result.ok) return []
  return result.data.map(c => ({ slug: c.slug }))
}

export async function generateMetadata({ params }) {
  const result = await getConceptBySlug(params.slug)
  if (!result.ok) return { title: 'Concept | Stoa' }
  return {
    title: `${result.data.name} | Stoa`,
    description: result.data.summary,
  }
}

export default async function ConceptDetailPage({ params }) {
  const result = await getConceptBySlug(params.slug)

  if (!result.ok) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link href="/concepts" className="text-sm text-stone-400 hover:text-stone-600">
          ← All concepts
        </Link>
        <div className="mt-6">
          <ErrorState message={result.error} />
        </div>
      </main>
    )
  }

  const { name, summary, explanation, philosopher, dailyLoop, relatedPractices } = result.data
  const badgeClass = loopColors[dailyLoop] ?? loopColors.any
  const loopLabel = loopDescriptions[dailyLoop] ?? dailyLoop

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link href="/concepts" className="text-sm text-stone-400 hover:text-stone-600">
        ← All concepts
      </Link>

      <div className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${badgeClass}`}>
            {loopLabel}
          </span>
        </div>

        <h1 className="mt-3 text-3xl font-bold text-stone-900">{name}</h1>
        <p className="mt-2 text-lg text-stone-500 leading-relaxed">{summary}</p>
        <p className="mt-1 text-sm text-stone-400">— {philosopher}</p>

        <div className="mt-8 space-y-4 text-stone-700 leading-relaxed">
          {explanation.split('\n\n').map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        {relatedPractices?.length > 0 && (
          <div className="mt-10 border-t border-stone-100 pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Related Practices
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {relatedPractices.map(practice => (
                <li
                  key={practice}
                  className="rounded-full border border-stone-200 px-3 py-1 text-sm text-stone-600"
                >
                  {practice}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  )
}
```

- [ ] **Step 8.2: Commit**

```bash
git add "app/concepts/[slug]/page.js"
git commit -m "feat: add /concepts/[slug] detail page"
```

---

## Task 9: Seed script — write and run

**Files:**
- Create: `scripts/seed-concepts.js`

- [ ] **Step 9.1: Create `scripts/seed-concepts.js`**

```js
import { initializeApp } from 'firebase/app'
import { getFirestore, collection, addDoc, getDocs, deleteDoc } from 'firebase/firestore'
import { concepts } from '../data/concepts.js'
import { readFileSync } from 'fs'

// Load .env.local manually (Node doesn't load it automatically)
const envFile = readFileSync('.env.local', 'utf-8')
const env = Object.fromEntries(
  envFile
    .split('\n')
    .filter(line => line.includes('=') && !line.startsWith('#'))
    .map(line => line.split('=').map(s => s.trim()))
)

const app = initializeApp({
  apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.NEXT_PUBLIC_FIREBASE_APP_ID,
})

const db = getFirestore(app)

async function seed() {
  const col = collection(db, 'concepts')

  // Clear existing docs first
  const existing = await getDocs(col)
  await Promise.all(existing.docs.map(d => deleteDoc(d.ref)))
  console.log(`Cleared ${existing.docs.length} existing concepts.`)

  // Write all 14 concepts
  for (const concept of concepts) {
    await addDoc(col, concept)
    console.log(`  + ${concept.name}`)
  }

  console.log(`\nSeeded ${concepts.length} concepts successfully.`)
  process.exit(0)
}

seed().catch(err => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
```

- [ ] **Step 9.2: Add seed script to `package.json`**

Open `package.json`, add to `"scripts"`:
```json
"seed": "node --experimental-vm-modules scripts/seed-concepts.js"
```

- [ ] **Step 9.3: Run the seed script**

```bash
npm run seed
```
Expected output:
```
Cleared 0 existing concepts.
  + Dichotomy of Control
  + Memento Mori
  ... (14 total)
Seeded 14 concepts successfully.
```

If you see a Firebase permissions error, go to Firebase console → Firestore → Rules → set to test mode (allow read, write: true for now).

- [ ] **Step 9.4: Verify in browser**

```bash
npm run dev
```

Open http://localhost:3000/concepts — you should see all 14 concept cards.
Click one — you should see the full detail page.
Stop with Ctrl+C.

- [ ] **Step 9.5: Commit**

```bash
git add scripts/seed-concepts.js
git commit -m "chore: add Firestore seed script for stoic concepts"
```

---

## Task 10: Root layout and home page

**Files:**
- Modify: `app/layout.js`
- Modify: `app/page.js`
- Modify: `app/globals.css`

- [ ] **Step 10.1: Update `app/globals.css`**

Replace the entire file with:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 10.2: Update `app/layout.js`**

```jsx
import { Geist } from 'next/font/google'
import './globals.css'
import Link from 'next/link'

const geist = Geist({ subsets: ['latin'] })

export const metadata = {
  title: 'Stoa',
  description: 'A daily Stoicism practice companion.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geist.className} min-h-screen bg-stone-50 text-stone-900 antialiased`}>
        <nav className="border-b border-stone-200 bg-white px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-2xl items-center justify-between">
            <Link href="/" className="text-lg font-semibold tracking-tight text-stone-900">
              Stoa
            </Link>
            <Link href="/concepts" className="text-sm text-stone-500 hover:text-stone-800 transition">
              Concepts
            </Link>
          </div>
        </nav>
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 10.3: Update `app/page.js`**

```jsx
import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 text-center">
      <h1 className="text-4xl font-bold text-stone-900">Stoa</h1>
      <p className="mt-4 text-lg text-stone-500 max-w-md mx-auto leading-relaxed">
        A daily companion for building a Stoic practice — morning intention, daytime awareness, evening reflection.
      </p>
      <div className="mt-8">
        <Link
          href="/concepts"
          className="inline-block rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-700 transition"
        >
          Browse Concepts
        </Link>
      </div>
    </main>
  )
}
```

- [ ] **Step 10.4: Verify the full app in browser**

```bash
npm run dev
```

Check:
- http://localhost:3000 — home page renders with "Browse Concepts" button
- http://localhost:3000/concepts — all 14 cards render, responsive on narrow window
- http://localhost:3000/concepts/memento-mori — detail page renders with full content and related practices
- http://localhost:3000/concepts/not-a-concept — shows error state, not a crash

Stop with Ctrl+C.

- [ ] **Step 10.5: Run full test suite**

```bash
npm test
```
Expected: all 10 tests pass.

- [ ] **Step 10.6: Commit**

```bash
git add app/layout.js app/page.js app/globals.css
git commit -m "feat: root layout with nav and home page"
```

---

## Self-Review

**Spec coverage check:**
- [x] `/concepts` list page with name + summary per card → Task 7
- [x] `/concepts/[slug]` detail with all required fields → Task 8
- [x] 14 concepts seeded into Firestore → Tasks 3 + 9
- [x] Firestore failure shows error state, not blank page → ErrorState component in Tasks 6, 7, 8
- [x] Mobile responsive → Tailwind `max-w-2xl`, `px-4 sm:px-6`, `flex-wrap` throughout
- [x] No in-app create/edit UI → read-only pages only
- [x] Philosopher "Various" handled → data has it; no special logic needed, renders fine

**Placeholder scan:** No TBDs, no "implement later" — all code blocks are complete.

**Type consistency:** `getConceptBySlug` and `getConcepts` return `{ ok, data?, error? }` throughout — consistent with usage in pages.
