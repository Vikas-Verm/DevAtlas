# Phase 2.015 learning — deterministic project structure discovery

Task #015 demonstrates how to turn a trusted, bounded filesystem walk into evidence without reading arbitrary source content.

Key ideas:

- `services/core-engine/src/project-structure.ts` authorizes the workspace/project grant before traversal and publishes only project-relative metadata.
- Stable entry IDs are derived from the project ID and relative path. Request IDs and timestamps remain volatile snapshot fields, so canonical entry comparisons stay deterministic.
- Parent relationships are validated before publication; malformed, duplicate, absolute or traversal paths fail closed.
- `services/core-engine/src/native-secure-fs.ts` bounds helper records and retains cancellation, revocation and unsupported-platform denial.
- `apps/desktop/src/renderer/App.vue` renders the snapshot in the Inspector; selecting a structure entry never reads source content.

Exercise: create an empty synthetic folder and a nested `src` tree, then compare two snapshots after removing `observationId` and `observedAt`. Which fields should remain identical?

Review questions:

1. Why is a relative path safer for the renderer than returning the canonical root?
2. Why must parent entries be validated before children are published?
3. Which fields are unsuitable for deterministic structural comparison?
4. What makes a partial snapshot different from a complete inventory?
5. Why does a native helper remain necessary after adding snapshot types?

Answers: 1) it avoids exposing unnecessary absolute paths; 2) it prevents orphan or inconsistent relationships; 3) request IDs and timestamps; 4) it reports a configured limit and does not claim full coverage; 5) types do not provide descriptor-relative containment or no-follow guarantees.
