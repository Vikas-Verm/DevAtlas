# Phase 2.015 learning — deterministic project structure discovery

Task #015 turns a trusted, bounded native walk into metadata evidence without reading arbitrary source content.

## What to study

- `services/core-engine/native/secure_fs_helper.c:144` walks one directory at a time. A depth-limited child returns a limit status, while the parent continues with its remaining siblings; a security or I/O error still aborts the walk.
- `services/core-engine/src/native-secure-fs.ts:58` parses bounded protocol records incrementally. It rejects malformed records and oversized lines instead of buffering untrusted helper output without a limit.
- `services/core-engine/src/project-structure.ts:153` authorizes the scoped grant, validates the root and converts flat native records into a snapshot. Duplicate paths, invalid relative paths and missing parents fail closed.
- `apps/desktop/src/renderer/App.vue:364` keeps expansion and selection as renderer-only state over the immutable snapshot. Expanding a directory does not perform another filesystem read.

## Core concepts

Recursive traversal must distinguish branch pruning from traversal termination. Reaching `maxDepth` on `deep/l1/l2/l3/l4` emits a partial-limit signal for that branch; it must not prevent `src`, `tests` or root files from being visited. The convention is root depth `0`; a directory is expanded only while the current directory depth is within the configured limit, and descendants beyond the limit are omitted.

The native protocol is a flat stream (`R`, `D`, `F`, `L`, `E`, `DONE`). `ProjectStructureService` validates parent-before-child ordering, derives stable IDs from `projectId + relativePath`, and sorts the completed snapshot. This gives exact-set tests stronger coverage than asserting only counts.

The renderer builds a hierarchy by checking parent expansion paths. It displays basenames in rows, complete relative paths only in the selected-entry details, and keeps request IDs/timestamps separate from canonical structural comparison. `.DS_Store`, generated directories, secrets, symlinks and special files are policy exclusions; legitimate hidden configuration files are not blanket-excluded.

## Practical exercises

1. In `services/core-engine/tests/project-structure.test.ts`, add a sibling before and after a depth-limited branch. Assert the exact relative-path set and verify that only the deep descendants are absent.
2. Compare two snapshots after removing `observationId` and `observedAt`. Explain why entry IDs, kinds, extensions and parent IDs should remain equal.
3. In `App.vue`, toggle a directory and confirm no IPC call occurs. Then use Refresh Structure and explain why a new file appears only after the explicit observation.
4. Inspect the CSS for `.structure-content`, `.structure-tree-panel` and `.structure-row`. Resize the window and identify which element owns overflow and why `min-width: 0` prevents horizontal expansion.

## Review questions and answers

1. Why is a relative path safer for the renderer than the canonical root? — It avoids exposing unnecessary absolute filesystem information.
2. Why validate parents before publishing children? — It prevents orphan and inconsistent relationships.
3. Which fields are unsuitable for deterministic structural comparison? — Observation IDs and timestamps are volatile.
4. What makes a partial snapshot different from a complete inventory? — It reports a configured limit and never claims full coverage.
5. Why continue siblings after a depth limit? — A limit applies to the affected branch, not unrelated evidence.
6. Why is an exact path-set assertion valuable? — It catches omissions even when aggregate counts look plausible.
7. Why does the native helper remain necessary after adding TypeScript contracts? — Types do not provide descriptor-relative containment or no-follow guarantees.
8. Why should expanding a folder be local UI state? — The snapshot already contains the authorized metadata and expansion must not widen filesystem access.
