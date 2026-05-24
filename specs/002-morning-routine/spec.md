# Spec: Morning Routine

**Branch:** `002-morning-routine`
**Status:** Draft

---

## User Story

As the app owner, I want a morning routine on the home page that surfaces two random stoic concepts each day so that I can read them, acknowledge them, and set my intention before the day begins.

---

## Acceptance Criteria

- [ ] The home page (`/`) shows a morning routine section with two randomly selected stoic concepts
- [ ] Each concept card shows the concept name, one-line summary, and links to its full page at `/concepts/[slug]`
- [ ] The same two concepts are shown for the entire calendar day — refreshing the page or returning later shows the same pair
- [ ] An "I've read these" button allows the user to mark the morning routine as complete
- [ ] After completing, both concept cards display a clear "done" indicator (e.g. a checkmark), and the button is replaced with a completion message
- [ ] Completion is recorded in Firestore under `dailyLogs/YYYY-MM-DD` with fields `morningConcepts: [slug1, slug2]` and `morningCompletedAt: timestamp`
- [ ] A new day (new date) always yields a fresh pair of concepts and a reset completion state
- [ ] Firestore read failure shows a clear error state — the page does not crash

---

## Data Model

**Collection:** `dailyLogs`
**Document ID:** `YYYY-MM-DD` (e.g. `2026-05-20`)

```
{
  morningConcepts: [string, string],   // slugs of the two selected concepts
  morningCompletedAt: Timestamp | null // set when user acknowledges
}
```

This document is created on first morning visit and extended by future features (daytime log, evening reflection).

---

## Edge Cases

- **Firestore unavailable on load:** Show an inline error state; do not crash or show a blank section
- **Already completed today:** Show both concepts with done indicators and a completion message — no button
- **New calendar day:** The date-based doc ID naturally yields a new document with fresh concepts; no special reset logic needed
- **Fewer than 2 concepts in Firestore:** Extremely unlikely (14 seeded), but if it happens show whatever concepts are available without crashing

---

## Out of Scope

- User choosing which concepts appear
- Daytime logging and evening reflection sections (future features)
- Metrics display / streak tracking (future feature — data is recorded now to enable it)
- Push notifications or reminders
- Authentication (personal app, single user)
