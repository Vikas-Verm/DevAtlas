# Phase 0.2 architecture learning guide

## Core concepts

1. **Branching strategy:** shared branches represent promotion states; feature branches isolate reviewable work. Mistake: working directly on release branches.
2. **Pull requests:** a review and evidence boundary, not just a merge button. DevAtlas PRs carry feature IDs, tests and rollback.
3. **Merge, squash and rebase:** merge preserves ancestry; squash condenses a feature; rebase rewrites unshared history. Promotion branches should preserve traceability.
4. **C4 architecture:** context, containers, components and code provide progressively detailed views.
5. **Modular monolith:** one deployable local product with strong internal boundaries; simpler than premature microservices.
6. **Process isolation:** a crash or privilege in one process should not compromise the renderer or entire workflow.
7. **Electron main/preload/renderer:** main has authority, preload exposes a narrow bridge, renderer presents UI.
8. **IPC:** messages cross process boundaries with schemas, correlation IDs, errors, cancellation and versioning.
9. **Event-driven work:** jobs emit ordered progress events; consumers must tolerate reconnects and backpressure.
10. **Polyglot persistence:** different stores serve different access patterns.
11. **Canonical versus derived data:** SQLite owns truth; graph/vector indexes can be rebuilt.
12. **Eventual consistency:** derived stores may lag and must expose stale status.
13. **Idempotency:** retrying the same job does not duplicate records or evidence.
14. **Dependency inversion:** core depends on adapter contracts, not Jira/Neo4j implementations.
15. **Graceful degradation:** unavailable AI must not disable deterministic analysis.
16. **Evidence provenance:** every conclusion points to producer, revision, location and limitations.
17. **AI orchestration:** LangGraph later coordinates typed states and bounded tools.
18. **Human in the loop:** external writes and ambiguous findings require approval.
19. **Resource-aware architecture:** services start only when hardware, disk and policy permit.
20. **Security boundaries:** every authority crossing validates input and fails closed.

### Exercises

1. Draw the C4 container diagram and mark the renderer, main, core, SQLite, graph, vector, AI and Jira trust boundaries. For each, write one allowed and one prohibited operation.
2. Given a failed Neo4j projection after SQLite commit, design an idempotent retry record and user-facing stale state without losing evidence provenance.

### Quiz

1. Why should `dev` be the source of new feature branches?
2. What security purpose does preload serve?
3. Why is Neo4j derived rather than canonical?
4. What makes a projection job idempotent?
5. What should a no-model path do?
6. Why are correlation IDs needed for jobs?
7. When is rebasing acceptable?
8. Why should Jira writes require preview and authorization?
9. What distinguishes observed evidence from an AI inference?
10. Why avoid one microservice per product module?

### Answer key

1. It keeps integration consistent. 2. It narrows privileged access. 3. It is rebuildable relationship-oriented projection. 4. Repeating it yields the same result. 5. Continue deterministic workflows explicitly. 6. To connect requests, events, logs and cancellation. 7. Before a branch is shared. 8. To prevent unauthorized external mutation. 9. Provenance and observation status. 10. It creates needless operational complexity.

Interview preparation: explain merge ancestry, Electron trust boundaries, canonical/derived storage, eventual consistency, idempotent retries, evidence-grounded RAG, human approval and resource-aware service scheduling.
