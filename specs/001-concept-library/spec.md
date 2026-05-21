# Spec: Concept Library

**Branch:** `001-concept-library`
**Status:** Draft

---

## User Story

As the app owner, I want a browsable reference library of core stoic concepts so that I can quickly understand any principle and know how it connects to my daily practice.

---

## Acceptance Criteria

- [ ] A `/concepts` page lists all stoic concepts, each showing its name and one-line summary
- [ ] Clicking a concept navigates to `/concepts/[slug]` with the full detail view
- [ ] Each concept detail page shows:
  - Name
  - One-line summary
  - Full explanation (medium depth — informative but not verbose)
  - Philosopher most associated with it (e.g., Marcus Aurelius, Epictetus, Seneca)
  - Which part of the daily loop it connects to (morning / daytime / evening / any)
  - Related practices (e.g., journaling, negative visualization)
- [ ] All concepts are seeded into Firestore at project setup — no in-app create/edit UI
- [ ] A Firestore read failure shows a clear error state (not a blank or broken page)
- [ ] Layout is responsive and readable on mobile

---

## Concepts to Seed

The following core stoic concepts will be defined and seeded:

1. Dichotomy of Control
2. Memento Mori
3. Amor Fati
4. Negative Visualization (Premeditatio Malorum)
5. The View from Above
6. Sympatheia (Interconnectedness)
7. Virtue as the Highest Good
8. The Four Stoic Virtues (Wisdom, Justice, Courage, Temperance)
9. Living According to Nature
10. Present Moment Focus
11. The Inner Citadel (Hegemonikon)
12. Journaling / Self-examination
13. Role Ethics (playing your roles well)
14. Impermanence

---

## Edge Cases

- **Firestore unavailable:** Show an inline error message; do not crash or render a blank list
- **Concept with no clear philosopher:** Field displays "Various" or is omitted gracefully
- **Mobile viewport:** List and detail pages must be usable on small screens without horizontal scroll

---

## Out of Scope

- Add, edit, or delete concepts from within the app
- Search or filter on the concepts list (can be added later)
- Links from concept pages to exercises or daily log (future features will link inbound to concepts)
- User authentication (personal app; auth deferred)
- Pagination (concept count is small and fixed)
