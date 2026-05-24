# Daytime Logging + Evening Reflection — Spec

**Status:** Draft

## Background

Feature 003 built a concept-picker section labelled "Evening" — but that behaviour belongs in the **Daytime** slot. This feature corrects the labelling (rename) and builds the real **Evening** reflection in its place.

## Part 1 — Rename: Evening → Daytime

Rename all code, test, and Firestore field references from "evening" to "daytime":

| Before | After |
|---|---|
| `components/EveningReflection.jsx` | `components/DaytimeLog.jsx` |
| `components/EveningConceptEntry.jsx` | `components/DaytimeEntry.jsx` |
| `saveEveningEntries()` in `lib/dailyLog.js` | `saveDaytimeEntries()` |
| Firestore fields `eveningEntries`, `eveningUpdatedAt` | `daytimeEntries`, `daytimeUpdatedAt` |
| Section heading "Evening" in component | "Daytime" |
| Test files and imports | Updated to match |

The home page section order becomes: **Morning → Daytime → Evening**.

## Part 2 — Evening Reflection (new)

### User story

As a daily Stoicism practitioner, I want to end each day by reflecting on what I did well and what I could have done better — tagged to specific concepts — so I can track growth over time and close the daily loop.

### Acceptance criteria

- [ ] The home page has an Evening Reflection section below Daytime
- [ ] The section has two prompts: **"What did I do well today?"** and **"What could I have done better?"**
- [ ] Each prompt has a free-form text area and a concept tag picker (multi-select from the full concept library)
- [ ] Concepts can be added to or removed from each prompt independently
- [ ] Already-tagged concepts are hidden from the picker for that prompt (but remain available in the other prompt)
- [ ] Progress auto-saves to Firestore (`dailyLogs/YYYY-MM-DD`) with a 500 ms debounce — no save button
- [ ] On return visit the same day, all text and concept tags are restored
- [ ] The section shows "Saved ✓" only after a confirmed Firestore write; "Unsaved…" during the debounce; "Saving…" during the write (matches Daytime pattern)
- [ ] Save errors show a non-blocking inline banner — the UI remains editable
- [ ] Firestore load errors show the standard `ErrorState` banner

### Data shape

Extends `dailyLogs/YYYY-MM-DD`:

```js
{
  // existing fields
  morningConcepts: [...],
  morningCompletedAt: <timestamp>,
  daytimeEntries: [{ slug, comment }],      // renamed from eveningEntries
  daytimeUpdatedAt: <timestamp>,            // renamed from eveningUpdatedAt

  // new evening fields
  eveningReflection: {
    wentWell:      { text: '', concepts: ['slug-a'] },
    couldImprove:  { text: '', couldImprove: ['slug-b'] },
  },
  eveningUpdatedAt: <timestamp>,
}
```

### Edge cases

- **Empty state:** Both text areas are blank and no concepts tagged — auto-save is not triggered until the user makes a change (same `userModified` guard as Daytime)
- **Same concept in both prompts:** Allowed — a concept can be tagged to "went well" and "could be better" independently (they are separate lists)
- **Firestore unavailable on save:** Non-blocking inline error; UI stays editable; next change re-triggers the debounce
- **No log doc yet (evening-only session):** `setDoc` with `merge: true` creates the doc; no crash

### Out of scope

- Editing previous days' reflections
- Concept tags shared between the two prompts (each prompt manages its own tag list independently)
- Rich text in the text areas
