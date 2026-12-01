# ADR-0016 — Logical entity identity

- Date: 2026-12-01; Status: PROPOSED; Architect review: pending; Owner approval: pending.
- Context: logical records must survive edits while content changes.
- Alternatives: path-only; content-only; scoped opaque logical IDs plus content identity.
- Decision: use scoped opaque logical IDs, with separate content hashes and revision identities.
- Rationale: supports rename candidates, dirty trees and historical evidence.
- Evidence: `docs/IDENTITY_AND_REVISION_MODEL.md`.
- Consequences: identity resolution requires evidence and scope.
- Security/resource implications: project isolation and hash computation are required.
- Affected IDs: 1.x, 2.x, 3.x, 13.x, 36.x.
