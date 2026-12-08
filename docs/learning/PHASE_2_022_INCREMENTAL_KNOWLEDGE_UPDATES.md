# Phase 2.022 — Incremental knowledge updates

## Core concepts

1. A content digest is evidence about bytes that were actually acquired; a commit or mtime is not a hash
   for unread content. Reuse therefore acquires current authorized bytes first.
2. A complete enumeration can establish a confirmed removal. A partial enumeration cannot prove absence,
   so the result is unknown and the prior publication is not relabeled current.
3. Cross-project evidence needs two independently authorized project identities, compatible revisions and
   explicit package/dependency provenance. Names, paths and co-location alone are insufficient.

## Code-reading references

- `services/core-engine/src/incremental-knowledge.ts`: cache compatibility, counters, coalescing and
  atomic publication.
- `services/core-engine/src/source-analysis.ts`: descriptor-relative acquisition and bounded worker parse.
- `services/core-engine/src/cross-repository.ts`: package identity matching and revocation filtering.
- `apps/desktop/src/renderer/App.vue`: explicit refresh control and honest update status.

## Exercises

- Add a test showing a partial structure scan reports unknown deletion rather than confirmed removal.
- Explain why a reused parser fact must receive the new snapshot identity while retaining its content digest.
- Add an ambiguous two-provider fixture and verify no supported relationship is published.

## Interview questions

1. What makes an incremental result trustworthy when the filesystem changes during acquisition?
2. Which guarantees can a static cross-repository import provide, and which require runtime evidence?
3. How would you bound a watcher queue on a large repository without turning dropped events into false
   deletion claims?

## Spaced revision

Review on Day 1, 3, 7, 14 and 30. On each review, explain digest-vs-metadata identity, complete-vs-partial
coverage and authorization-scoped cross-project evidence before revisiting the code exercises.

## R1 correction exercises

- Use browser devtools or Vue inspection to explain why a block child with `height: 100%` can lose its
  height constraint inside a grid parent, and identify the `min-height: 0` boundaries that restore it.
- Given two projects with identical counters, identify the project, grant, snapshot and generation fields
  required before showing a refresh reply.
- Inspect a supported cross-project row and separate package identity, source location, endpoint revision,
  static provenance and runtime claims.

## R2 layout and regression exercises

- Draw the actual `.structure-view` DOM as grid items. Explain how optional siblings create implicit
  rows when fewer explicit tracks are declared, and why wrapping them into one auto-sized overview
  track leaves only the content region flexible.
- At 1280×800 and 1440×900, record `getBoundingClientRect()` for the header, overview, tabs, local
  toolbar and scroll region in a small and a 40-file project. Check the tab/toolbar coordinates after
  opening and closing the bounded knowledge disclosure.
- Build a renderer interaction regression that switches projects and all six tabs, then verifies the
  same overview-to-tabs geometry while preserving Inspector selection and project-scoped knowledge.
