# Phase 1.009 — Bounded project observations

`services/core-engine/src/observations.ts` demonstrates how to read local project metadata without turning observation into indexing. Authorization happens first through the session-bound `READ_SOURCE` grant. The service then verifies the trusted root, iterates directories with bounded depth/entry/deadline limits, skips symlinks and sensitive/generated locations, and emits evidence with explicit status.

Manifest dependencies are declarations, not proof that a framework is running. `package.json`, `pyproject.toml` and `requirements.txt` are the only supported manifest inputs in this increment. The Inspector reports observed counts and declared hints without health claims.

## Review questions and answers

1. Why does observation accept a grant ID instead of a renderer path? — The grant resolves to a trusted, scoped canonical root.
2. Why are symlinks skipped? — They can escape the approved root and introduce replacement races.
3. What does `PARTIAL` mean? — A configured resource boundary stopped traversal; the result is not a complete inventory.
4. Is Express running when `express` appears in `package.json`? — No; it is only a declared dependency evidence item.
5. What happens after disconnect? — Authorization fails closed and the observation cannot continue or be presented as current.
