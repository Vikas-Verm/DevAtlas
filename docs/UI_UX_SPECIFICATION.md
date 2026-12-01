# UI/UX specification

Status: proposed implementation contract for the future desktop shell; not implemented in Phase 0.1.

The main information architecture separates daily engineering work from the AI Engineering Lab. Core navigation is keyboard-first and evidence-oriented, with a persistent workspace/revision selector and resizable panels. Graphs always have a table alternative and source links. Findings display provenance, revision, coverage and uncertainty.

## Shell contract

The global toolbar owns project selection, universal search, notifications and the command palette. The sidebar can collapse and remembers its state. The center is a tabbed workspace. The right inspector shows source, evidence and captured variables. The bottom panel shows terminal, logs and tests. The status bar reports revision, connection state, privacy mode and stale state.

## Required state model

Each screen must explicitly render `loading`, `empty`, `error`, `stale`, `permission-denied` and `unsupported`. An unavailable captured value is `unavailable`, never a fabricated null. Observed runtime facts, static candidates, user proposals and AI suggestions use distinct labels.

## Accessibility and privacy

Keyboard focus is visible; Cmd/Ctrl+K opens commands; colors are never the only status channel; source ranges are navigable by keyboard; redaction status is visible before export. External AI is opt-in and disabled by default. No dashboard should imply employee productivity ranking.
