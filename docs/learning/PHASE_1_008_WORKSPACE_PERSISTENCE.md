# Phase 1.008 — Workspace persistence: focused learning

Task #008 separates metadata persistence from authorization. `services/core-engine/src/workspace-persistence.ts` validates a versioned document and atomically replaces it; `services/core-engine/src/workspace.ts` restores project identities and canonical roots but creates no active grant. The Electron main process selects the application-owned location under `app.getPath('userData')` in `apps/desktop/src/main/main.ts`.

## Key ideas

- Atomicity: write a temporary document, then rename it; a failed write leaves the prior file intact.
- Schema versions: unsupported versions are rejected instead of guessed or silently migrated.
- Restoration: stable workspace/project IDs and names return after restart, while session capabilities expire with the process.
- Metadata versus authorization: a saved canonical root describes a registered project; only a fresh trusted verification can create a new `READ_SOURCE` grant.
- Safe reconnection: direct reconnection uses the trusted stored root, verifies `realpath` and directory status, and offers explicit native-picker fallback if verification fails.

## Review questions and answers

1. Why are grant IDs absent from the persisted document? — They authorize a session and must not survive process lifetime.
2. What happens when storage is corrupt? — The manager reports a storage status and restores no projects or authority.
3. Why is rename used after writing a temporary file? — It prevents a partial write from replacing the last valid document.
4. What proves a direct reconnect is safe? — The trusted project ID selects the stored root, then canonicalization and directory validation must match it.
5. Why is SQLite still documented? — It remains the approved canonical long-term store; this increment uses the approved adapter boundary without starting an unreviewed migration.
