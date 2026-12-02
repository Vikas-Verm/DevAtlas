# Phase 1 traceability — Task #007

| Feature ID | Requirement              | Evidence                                                                                                                                                  | Status                                                   |
| ---------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 1.01       | Connect local folder     | `apps/desktop/src/main/workspace-ipc.ts`, native `dialog.showOpenDialog`, `apps/desktop/src/renderer/App.vue`, `apps/desktop/tests/workspace-ipc.test.ts` | IMPLEMENTED_UNVERIFIED pending manual desktop acceptance |
| 1.17       | Read-only connections    | `services/core-engine/src/workspace.ts` (`READ_SOURCE`, `readOnly: true`), revocation tests                                                               | IMPLEMENTED_UNVERIFIED pending manual desktop acceptance |
| 1.18       | Exclusion rules boundary | No scanning or exclusion execution in Task #007; no source access API exposed                                                                             | DEFERRED to later discovery increment                    |

Task #007 intentionally does not implement persistence, source traversal, module registry, indexing, AI, Jira or production filesystem enforcement. Task #008 implements only the 1.12, 1.13, 1.16 and 1.19 workspace metadata persistence slice behind a transitional storage adapter; production SQLite migration, source observations and the module registry remain future work. All other product features remain PLANNED.
