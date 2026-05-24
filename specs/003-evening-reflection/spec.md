# Evening Reflection — Spec

**Status:** Draft

## User story

As a daily Stoicism practitioner, I want to end my day by selecting which stoic concepts came up and writing a brief note on each, so that I build the habit of connecting philosophy to lived experience.

## Acceptance criteria

- [ ] The home page has an Evening Reflection section below the Morning section
- [ ] The section shows a concept picker: a searchable/scrollable list of all concepts from the library that the user can add to their reflection
- [ ] Each added concept appears as a card with the concept name and a text area for a comment
- [ ] The user can remove any added concept (and its comment) from the reflection
- [ ] Progress is auto-saved to Firestore (`dailyLogs/YYYY-MM-DD`) as the user types or makes changes — no explicit save button required
- [ ] On return visit the same day, all previously added concepts and comments are restored
- [ ] The section shows a visual "complete" indicator once at least one concept has been saved
- [ ] Firestore read/write failures surface a clear inline error message (same pattern as morning routine)
- [ ] While saving, a subtle indicator shows the save is in progress

## Data shape

Extends the existing `dailyLogs/YYYY-MM-DD` Firestore document:

```js
{
  // existing morning fields
  morningConcepts: ['slug-a', 'slug-b'],
  morningCompletedAt: <timestamp>,

  // new evening fields
  eveningEntries: [
    { slug: 'memento-mori', comment: 'Thought about...' },
    { slug: 'amor-fati',    comment: '' },
  ],
  eveningUpdatedAt: <server timestamp>,
}
```

`eveningEntries` is the ordered array of selected concepts + comments. `eveningUpdatedAt` is updated on every save.

## Edge cases

- **No concepts selected:** The section shows the picker in an empty state with a prompt ("Which concepts came up today?"). No save is triggered until at least one concept is added.
- **Duplicate concept:** The picker prevents adding the same concept twice (disable or hide already-selected ones).
- **Auto-save conflict:** If the user types quickly, debounce saves (500 ms) to avoid hammering Firestore on every keystroke.
- **Firestore unavailable:** Show an error banner. Previously saved data is still displayed (Firestore SDK offline cache).
- **Empty comment:** Allowed — selecting a concept without a comment is valid.

## Out of scope

- Editing reflections from previous days
- Structuring entries as "what went well / what would you change" — the concept + comment format replaces that
- Tying reflection entries to the two morning concepts specifically
- Rich text or attachments in comment fields
