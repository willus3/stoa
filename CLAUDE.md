# Stoa

Personal web app for building a daily stoicism practice. Covers the full daily loop — morning intention setting, daytime logging of stoic methods as they're used, and evening reflection — backed by a concept library with clear definitions of every core stoic principle, exercises tied to specific concepts, and progress metrics over time. Built for personal use by the project owner.

## Tech stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS
- **Backend:** Next.js API routes (no separate Express server)
- **Data:** Firebase / Firestore
- **Hosting:** Vercel
- **Tests:** Playwright (E2E), Vitest (unit)

## How we work

This project uses spec-driven development. The principles live at `.specify/memory/constitution.md`.

For any non-trivial feature, just say "let's build a feature for X" — the workflow takes over from there. Three approval gates: after the spec, after the plan, before merging.

## Conventions

- Branches: `NNN-feature-name` (zero-padded numeric prefix)
- Commits: Conventional Commits (`feat:`, `fix:`, `refactor:`, etc.)
- Per-feature work lives under `specs/NNN-name/`
- Pre-commit hook runs secret scan and lint automatically
