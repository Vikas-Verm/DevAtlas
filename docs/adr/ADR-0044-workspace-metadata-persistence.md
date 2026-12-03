# ADR-0044 — Versioned workspace metadata persistence

- Date: 2026-12-02
- Status: PROPOSED FOR TASK #008 REVIEW
- Scope: Phase 1 workspace persistence; feature IDs 1.12, 1.13, 1.16, 1.19

## Decision

Task #008 places a `WorkspacePersistence` adapter behind the trusted core-engine boundary. The first implementation uses an application-owned, versioned JSON document written with a temporary file and atomic rename. Electron stores it beneath `app.getPath('userData')`; tests inject isolated adapters and temporary locations. Connected project directories are never used for storage.

Only workspace and project metadata, canonical roots and lifecycle descriptors are persisted. Capability tokens, session IDs and active grants remain memory-only. On restart, stable workspace/project identities are restored, but every project is disconnected and requires a fresh directory verification before a new grant is issued.

## Migration boundary

ADR-0009 and ADR-0021 remain the approved long-term SQLite direction, but their implementation is still pending. The JSON adapter is an explicit transitional implementation for this increment; its schema version and adapter interface provide the migration boundary. A future SQLite migration must import validated metadata, preserve identities and revocation history, and never migrate capability tokens.

## Security and failure behavior

Stored documents are strict-schema validated. Missing, corrupt or unsupported documents fail closed to an empty authorization state while retaining the file for diagnosis. Writes use atomic replacement so a failed write does not silently replace the previous document. Direct reconnection uses only the trusted stored root and falls back to an explicit native folder selection when identity or accessibility cannot be verified.
