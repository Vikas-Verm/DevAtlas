# Phase 0.3 traceability

All mapped product entries remain PLANNED. This is specification evidence, not product verification.

| Feature IDs              | Design artifacts                                           | Planned acceptance                                                                                      |
| ------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1.01, 1.13, 1.17, 1.18   | identity, permission, IPC, SQLite                          | scoped grant lifecycle; traversal/symlink rejection                                                     |
| 2.01–2.06, 2.11–2.12     | low-level boundaries, identity, evidence                   | synthetic discovery/route facts with coverage                                                           |
| 3.01–3.05, 3.12–3.20     | graph projection, consistency, evidence                    | parameterized project-scoped projection and stale recovery                                              |
| 4.01–4.04, 4.09          | one-click architecture entry and system/module projections | connected-project navigation; no implicit authorization                                                 |
| 4.05–4.08, 4.14, 4.17    | API/function/database/event/lineage projections            | evidence-backed relationships with unresolved and inferred labels                                       |
| 4.18–4.20                | explorer interaction and accessible table alternative      | drill-down, nodes, zoom/pan, groups, search/filter and Inspector                                        |
| 4.21–4.22                | before/after comparison and architecture drift             | revision-compatible added/removed/changed/unknown evidence                                              |
| 4.24                     | redacted architecture export                               | filtered view export preserves revision/provenance/coverage                                             |
| 5.01–5.26, 39.01–39.40   | vector/retrieval contracts                                 | dimensions, filters, citations and exact-reference tests later                                          |
| 7.03–7.21                | jobs, service lifecycle, errors                            | bounded commands, health and cancellation                                                               |
| 9.01–9.19                | evidence, contracts, sequences                             | trace provenance/redaction tests                                                                        |
| 13.01–13.35              | identity/revision, branch-aware workspace and Git workflow | dirty/branch/detached/conflict/worktree fixtures; explicit mutation authorization                       |
| 14.01–14.16              | release branch reachability and comparison                 | dev/stage/master divergence, rewrite and equivalent-patch fixtures                                      |
| 15.01–15.26              | project-aware API Workbench                                | route catalogue, provenance-aware request template, bounded authorized execution and redaction fixtures |
| 23.08, 23.28, 23.35      | jobs, permission, error model                              | approved test execution evidence                                                                        |
| 36.01–36.30              | permissions, security, threat model                        | fail-closed path/IPC/secret/export tests                                                                |
| 40.01–40.24              | graph design                                               | bounded Cypher examples and rebuild contract                                                            |
| 41.01–41.30, 42.01–42.25 | AI contracts                                               | deterministic fallback, tool approval and bounded roles                                                 |
| 43.01–43.20, 44.01–44.24 | AI/service/testing design                                  | model-absent fallback and evaluation contracts                                                          |
| 17.02, 45.01–45.32       | Jira contracts                                             | synthetic pagination/cache/preview/audit tests                                                          |

Each future implementation must add a concrete acceptance test, actual result, revision and evidence before changing status.
