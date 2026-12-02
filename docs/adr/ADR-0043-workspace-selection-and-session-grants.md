# ADR-0043 — Trusted workspace selection and session folder grants

- Date: 2026-12-02
- Status: ACCEPTED FOR TASK #007; architect/owner review pending
- Scope: Phase 1 first vertical slice; feature IDs 1.01, 1.17, 1.18

## Decision

The Electron main process owns native directory selection and an in-memory workspace session. The renderer can request a native directory dialog but cannot submit a path as authorization. The selected path is canonicalized with `realpath`, checked as a directory, and registered only once per canonical root in the session.

Each registered project receives an opaque session-bound grant scoped to one workspace, project and `READ_SOURCE` capability. Grants are read-only, fail closed for unknown/wrong-scope/revoked values, and are revoked on disconnect or window-session cleanup. The renderer receives descriptors and grant IDs, never canonical absolute roots.

Persistence, source traversal, filesystem containment at file-open time, symlink/TOCTOU hardening and managed core-engine execution remain later increments. A selected symlink is resolved to its canonical target for duplicate detection; this does not claim protection against future replacement races.

Only `workspace.selectFolder`, `workspace.list` and `workspace.disconnect` are exposed through preload. IPC requires the main frame and an approved production file URL or loopback development origin. Packaged mode ignores `DEVATLAS_RENDERER_URL`.
