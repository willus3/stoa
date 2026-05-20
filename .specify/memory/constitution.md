# Stoa Constitution

## Core Principles

### I. Spec Before Code (NON-NEGOTIABLE)
Every non-trivial change starts with a written spec and an approved plan. No exceptions for "small" features — they grow. Ambiguity caught in the spec phase is the cheapest bug fix possible. If a spec is missing or unclear, stop and write or clarify it before writing code.

### II. Errors Are Values
Functions return their failure modes. Throwing is reserved for genuinely exceptional cases (out-of-memory, unrecoverable system state). Public APIs return result objects like `{ ok: false, error: "..." }` so callers can handle failure explicitly and tests can assert on it.

### III. Boring Beats Clever
When two approaches solve the same problem, prefer the one a stranger could understand in six months without explanation. Reject clever one-liners, premature abstractions, and patterns introduced for their own sake. Three repetitions before extracting.

### IV. Tests Prove Behavior (NON-NEGOTIABLE)
A feature is not "done" until tests assert each acceptance criterion. Tests live alongside the code they verify. No mocking what should actually be tested. Test-first when feasible; red-then-green is enforced by the SDD workflow.

### V. One Concern Per Function
Functions stay under 50 lines. If a function needs an "and" to describe what it does, it's two functions. Modules have a single responsibility — what they own should be obvious from the filename.

## Code Quality Standards

- **Language:** Plain JavaScript with JSDoc annotations. No TypeScript.
- **Documentation:** Every exported function has a JSDoc block with `@param`, `@returns`, and `@throws` (use `@throws {never}` for functions that don't throw).
- **No `console.log` in committed code.** Use the project logger.
- **No hardcoded secrets.** Use `.env` and read via a config module. The pre-commit hook will block secrets.
- **Conventional Commits required.** `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`. One logical change per commit.

## Security Non-Negotiables

- All user input is validated at the boundary (Zod or equivalent).
- Auth checks live on the server. Never trust the client.
- SQL via parameterized queries or an ORM. Never string concatenation.
- Passwords via bcrypt (≥10 rounds) or argon2.
- Rate limit any endpoint that touches auth, sends email, or costs money.

## Development Workflow

The project uses GitHub Spec Kit for spec-driven development:

1. `/feature-new <name>` to start any non-trivial work
2. Specify → Clarify → Plan → Tasks → Implement → Review
3. Three human gates: after spec, after plan, before merge
4. Per-feature branches named `NNN-feature-name` (zero-padded)
5. Hooks enforce quality: pre-commit (lint + secret scan + unit tests) and pre-push (full suite + build + blocks direct push to main)
6. Code review by the `code-reviewer` subagent with fresh context before merge

## Governance

This constitution supersedes other practices. Amendments require a written Architecture Decision Record documenting:
- What's changing and why
- What code/specs need updating as a consequence
- Reviewed and committed before any implementing code

If a hook blocks a commit, fix the underlying issue. Do not use `--no-verify`. Do not disable hooks.

**Version**: 1.0.0 | **Ratified**: 2026-05-19 | **Last Amended**: 2026-05-19
