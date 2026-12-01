# DevAtlas AI — Task DEVATLAS-003 Remediation R1

## Review status

This report records the narrowly scoped Phase 0.3 specification remediation requested after the Software Architect decision “PASS WITH CONDITIONS.” It does not start Task #004, implement application services, install dependencies, merge into `dev`, or promote any feature to a product status other than `PLANNED`.

Verified results are labelled **Verified**. Proposed architecture and future implementation decisions are labelled **Proposed**.

## A. Review finding summary

**Verified:** the previous completion report listed 10 machine-readable JSON contracts although the approved Task #003 scope required 20. R1 adds and validates the 10 missing schemas, adds positive/negative examples to all 20, documents a precise compatibility policy, records the limits of the standard-library validator, expands specification tests, and completes the 25-topic learning coverage matrix.

**Verified:** no application functionality was implemented. Blueprint validation reports `product_verified=0`; all feature register entries remain `PLANNED`.

**Proposed:** the compatibility policy and ADR-0032 are ready for independent architect/owner approval. They are not represented as runtime support until a later implementation slice.

## B. Contract counts

| Measure | Previous report | R1 result |
|---|---:|---:|
| Machine-readable JSON Schema contracts | 10 | 20 |
| Contract examples | Partial | Valid and invalid examples on all 20 |
| Third-party validator dependencies | 0 | 0 |
| Production services implemented | 0 | 0 |

## C. Complete schema inventory

All paths are relative to `specs/contracts/v1/` and use JSON Schema Draft 2020-12. Each schema is a closed object with a stable `$id`, `schemaVersion`, required/optional fields, types, enums or bounds where applicable, `examples`, and `x-invalidExamples`. Scope, privacy, authorization and compatibility rules are defined in `docs/DATA_CONTRACTS.md`, `docs/IPC_PROTOCOL_SPECIFICATION.md`, and the policy fixtures.

1. `request-envelope.schema.json`
2. `response-envelope.schema.json`
3. `error-envelope.schema.json`
4. `workspace-descriptor.schema.json`
5. `project-descriptor.schema.json`
6. `repository-descriptor.schema.json`
7. `folder-grant.schema.json`
8. `source-location.schema.json`
9. `revision-reference.schema.json`
10. `source-snapshot.schema.json`
11. `evidence-record.schema.json`
12. `job-request.schema.json`
13. `job-status.schema.json`
14. `job-event.schema.json`
15. `cancellation-request.schema.json`
16. `service-health.schema.json`
17. `projection-status.schema.json`
18. `permission-decision.schema.json`
19. `audit-event.schema.json`
20. `redaction-metadata.schema.json`

The schemas remain conceptual contracts for later AI, Jira, graph and vector implementation phases. No service implementation was added.

## D. Schema compatibility policy

**Selected proposed policy:** strict writers and privileged requests; tolerant readers only for explicitly additive response/event evolution; migration for persisted records; adapters isolate internal domain models.

| Contract category | Version behavior |
|---|---|
| Requests and privileged command payloads | Exact supported major/minor protocol match. Closed objects reject unknown fields. Unknown enum values and unsupported versions are rejected; no silent acceptance. |
| Responses | Same major is required. Additive optional fields may be ignored by a tolerant older reader only where the response contract declares that behavior. Required-field or semantic changes require a new minor/major contract as appropriate. |
| Events | At-least-once delivery is assumed. Consumers deduplicate by event identity, tolerate declared additive fields, and reject unknown event kinds or incompatible versions. |
| Persisted records | Version is stored. Breaking changes require an explicit migration; old records are not silently reinterpreted. |
| Internal domain models | Not wire-compatible by default. Boundary adapters map versioned contracts to internal types and fail closed on unsupported input. |

Major changes include removing/renaming required fields, changing field meaning/type, narrowing accepted values, changing authorization semantics, or changing event identity/order semantics. Minor changes may add optional fields to tolerant response/event readers. Any change to a privileged request is treated as breaking unless a version-specific payload and capability negotiation explicitly authorize it. Unknown fields are rejected for privileged requests. Unknown enum values are unsupported. An unsupported protocol version returns an `UNSUPPORTED` error with supported versions/capabilities; it is not downgraded silently.

Valid compatibility example: a v1 response gains optional `diagnostics`; a tolerant v1 reader ignores it. Invalid compatibility example: a v1 privileged request includes `executeAnyCommand`; the closed schema rejects it. Invalid protocol examples are documented in `docs/IPC_PROTOCOL_SPECIFICATION.md`.

## E. Test counts

**Verified previous baseline:** the historical `PROJECT_STATUS.md` recorded 9 tests for the earlier increment; the pre-remediation Task #003 suite had 20 tests in the existing repository state.

**Verified R1 result:** `python3 -m unittest discover -s tests -v` ran 26 tests, 26 passed, 0 failed, exit code 0. The 26 include 16 Phase 0.3 specification tests and 10 blueprint regression tests. No tests were skipped by the runner.

## F. Negative and invariant coverage matrix

| Area | Checks now present | Result |
|---|---|---|
| Baseline integrity | Source tampering, missing/duplicate IDs, coordinated original-ID replacement, catalogue mismatch | Automated; pass |
| Jira/status integrity | Incorrect Jira IDs and unauthorized product-status promotion | Automated; pass |
| Contracts | Every contract valid example; missing required field; wrong type; invalid enum; unsupported schema version; unknown privileged field | Automated; pass |
| Source/revision/cancellation/projection | Invalid examples for source location, revision reference, cancellation request and projection status | Automated; pass through all 20 schema example checks |
| Permission policy | Same-project allow; cross-project deny; revoked/expired deny; missing capability deny; Jira write approval required/allowed | Seven synthetic fixtures; pass |
| State transitions | Illegal job transition; terminal mutation; cancelled-worker result; duplicate/out-of-order events; evidence provenance promotion; stale projection | Automated reference functions; pass |
| Projection consistency | Scope mismatch, duplicate event, retry/rebuild transition, idempotency-key consistency | Lightweight reference checks; pass |
| Vector invariants | Dimensions, model identity/version, and project scope mismatch | Automated; pass |
| SQLite specification | Explicit foreign keys, orphan rejection, scoped uniqueness, invalid state rejection | In-memory SQLite; pass |

These are specification/reference checks, not OS-level filesystem enforcement, production workers, vector database behavior, or product functionality. A production projection worker and runtime authorization integration remain deferred.

## G. Validation limitations

The validator intentionally remains standard-library-only and is not a complete JSON Schema implementation. `docs/CONTRACT_VALIDATOR_LIMITATIONS.md` records the boundary.

Supported in this increment: root object type, closed-object fields, required fields, `const`, `enum`, scalar types, string length, numeric bounds, schema inventory, examples, SQL checks, transition helpers, permission fixtures and blueprint reconciliation.

Not enforced by the current lightweight validator: `pattern`, `format`, nested `items`, `$ref`, `oneOf`, `allOf`, `anyOf`, `if`, `then`, `else`, `minItems`, and `maxItems`. No references are currently resolved. Unsupported keywords are reported by `validate_phase03.py` and printed in validation output. Nested constraints requiring unsupported keywords are not claimed as verified.

Task #004 or the TypeScript foundation should select a standards-compliant Draft 2020-12 validator. Python-side standards-compliant validation should be evaluated separately when the AI service is implemented. This future direction is recorded in proposed ADR-0032. No paid tooling is required.

## H. Learning coverage matrix

`docs/learning/PHASE_0_3_LOW_LEVEL_DESIGN.md` now explicitly covers all 25 requested topics:

1. HLD versus LLD — bounded contexts versus fields/transitions.
2. Data contracts — renderer/core/adapter promises.
3. JSON Schema — shape constraints, not authorization.
4. Validation versus authorization — valid paths can still be denied.
5. UUIDs/content-addressed identity — logical identity versus bytes.
6. Git revisions/working-tree snapshots — commits do not capture dirty state.
7. Normalization — separate tables prevent contradictory facts.
8. Primary/foreign keys — identity and orphan rejection.
9. Indexes — scoped lookup performance.
10. Transactions — atomic canonical mutation and outbox event.
11. SQLite WAL — concurrent readers and checkpoint tradeoffs.
12. Schema migrations — deliberate versioned evolution.
13. State machines — legal cancellation and terminal states.
14. Idempotency — replay-safe effects.
15. Transactional outbox — durable projection handoff.
16. At-least-once delivery — duplicates/retries are expected.
17. Eventual consistency — stale/rebuilding derived stores.
18. Capability security — explicit operation authority.
19. Trust boundaries — renderer/core/adapters/optional services.
20. STRIDE — systematic threat review.
21. Evidence provenance — producer, revision, timestamp and limitations.
22. Graph data modeling — scoped nodes and typed edges.
23. Vector dimensions/model compatibility — compatible embedding spaces only.
24. AI tool authorization — models propose; policy/core authorize.
25. Human-in-the-loop approvals — accountable external mutation decisions.

The three exercises, ten assessment questions, separate answer key, and interview preparation remain preserved. This is learning content, not product implementation evidence.

## I. Environment observations

**Verified tools on 2026-12-01:** macOS paths report Python 3.14.4, Node.js v20.19.0, npm 10.8.2, Git 2.48.1, SQLite 3.51.0, and Docker executable `/usr/local/bin/docker`. Java command exists at `/usr/bin/java` but reports that no Java Runtime is installed. No dependency installation was performed. RAM and CPU remain unverified because permitted system measurements were unavailable/restricted.

**Verified filesystem measurements:**

- `df -h .` and `df -h /System/Volumes/Data`: `/dev/disk3s5`, 228 GiB total, 142 GiB used, 36 GiB available, mounted at `/System/Volumes/Data`.
- `df -h /`: `/dev/disk3s1s1`, 228 GiB total, 15 GiB used, 36 GiB available, mounted at `/`.
- Previous Task #003 filesystem audit: approximately 15 GiB available, a separate earlier observation.
- Owner-provided System Settings screenshot: 245.11 GB total, 203.32 GB used, calculated 41.79 GB remaining; System Data 67.91 GB; macOS 55.25 GB; Applications 43.82 GB; Documents 31.13 GB; Developer 2.07 GB; Bin 1.99 GB.

The screenshot category totals and `df` filesystem observations are different measurement methods and are not claimed equivalent. No deletion or cleanup was performed, and no cause for the discrepancy is inferred.

## J. Files created and modified

Created:

- `docs/CONTRACT_VALIDATOR_LIMITATIONS.md`
- `docs/TASK_003_REMEDIATION_REPORT.md`
- `docs/adr/ADR-0032-contract-validation.md`
- `specs/policy/permission_fixtures.json`
- The ten missing schemas listed in section C.

Modified:

- `PROJECT_STATUS.md`
- `docs/DATA_CONTRACTS.md`
- `docs/IPC_PROTOCOL_SPECIFICATION.md`
- `docs/TASK_003_COMPLETION_REPORT.md` (historical report retained; remediation pointer appended)
- `docs/learning/PHASE_0_3_LOW_LEVEL_DESIGN.md`
- `scripts/validate_phase03.py`
- The ten pre-existing schemas to add examples/negative examples.
- `tests/test_phase03_specifications.py`

No application source, service scaffold, dependency manifest, real repository, Jira connection, Neo4j/Qdrant instance, model, or production database was added.

## K. Commands and results

| Command | Result |
|---|---|
| `python3 scripts/validate_blueprint.py` | Exit 0; `modules=45 entries=1026 original=994 jira=32 phases=0..17`, `product_verified=0` |
| `python3 scripts/validate_phase03.py` | Exit 0; `contracts=20`, SQLite validated; unsupported list printed |
| `python3 -m unittest discover -s tests -v` | Exit 0; 26 run, 26 passed, 0 failed, 0 skipped |
| `python3 -m json.tool docs/modules.json` | Exit 0 |
| `python3 -m json.tool docs/BASELINE_V1_0_MANIFEST.json` | Exit 0 |
| `df -h . /` | Exit 0; root/data filesystem observations recorded in section I |
| `df -h /System/Volumes/Data` | Exit 0; data volume observation recorded in section I |

Deferred/not executed: standards-compliant JSON Schema validation, OS-level filesystem enforcement, production projection worker, real vector database, runtime service integration, RAM/CPU measurement, Java-dependent checks, and external Jira/repository checks. These were outside the approved remediation boundary or unavailable without installation/external access.

## L. Remaining blockers and unresolved decisions

- Owner/architect approval of the proposed compatibility policy and ADR-0032.
- Selection of standards-compliant TypeScript JSON Schema tooling and separate Python AI-service validation approach.
- Final Node/Python versions and lockfile policy.
- Electron/core supervision and IPC transport/authentication implementation.
- SQLite driver/WAL/migration implementation details.
- Neo4j/Qdrant/custom-vector deployment and licensing review.
- Credential-store abstraction and concrete threat controls.
- GitHub default-branch governance (`dev` is currently reported as default; no change was authorized).
- No accessible Task #003 pull request was returned by the attempted GitHub API query in the restricted environment.

## M. Readiness for merge into `dev`

**Verified:** remediation validation is green, the branch scope is preserved, and no Task #004 or production implementation work was introduced.

**Decision:** ready for independent architecture review and merge-approval consideration, not self-approved for merge. Merge remains blocked until the owner/architect accepts the documented proposed decisions and reviews the final branch diff. No merge or promotion was performed by this remediation.

## N. Architecture and decision record summary

### Proposed monorepo structure

```text
apps/desktop/                 Electron/Vue renderer shell (future)
packages/contracts/           Versioned schemas, typed adapters, fixtures
packages/core/                Workspace/project/grant/job orchestration
packages/storage/             SQLite schema, migrations, repositories
packages/projections/         Outbox consumers and consistency state
services/ai/                  Optional Python AI service boundary
services/integrations/       Optional Jira/Git adapters
specs/                        Machine-readable contracts and policy fixtures
docs/                         Product, architecture, learning and ADR records
scripts/                      Standard-library validation and audit tools
tests/                        Specification and future runtime tests
```

This is a proposal; no runtime folders were scaffolded.

### Proposed service boundaries

The local desktop shell owns presentation only. A core boundary owns authorization, orchestration and job state. SQLite is the canonical local store. A transactional outbox feeds independently rebuildable graph/vector projections. Source/Git and optional Jira adapters are capability-scoped and read-only by default. The optional AI service receives redacted, evidence-linked context and cannot directly authorize mutations. Human approval is required for external writes. Neo4j, custom vector storage, Qdrant, RAG, GraphRAG, LangGraph, MCP and LLMOps remain preserved objectives, not implemented services.

### ADR statuses

**Accepted product/workflow decisions:** ADR-0001 scope (documentation-only baseline), ADR-0002 Obsidian Amber (UI implementation out of scope), ADR-0003 optional Jira (technical details proposed), ADR-0004 Git workflow, ADR-0010 AI optional (technical implementation proposed), ADR-0012 security constraint (controls proposed), ADR-0031 Phase 0.3 boundary.

**Proposed/pending approval:** ADR-0005 monorepo, ADR-0006 runtimes, ADR-0007 Electron boundary, ADR-0008 communication, ADR-0009 storage, ADR-0011 evidence, ADR-0013 service lifecycle, ADR-0014 testing, ADR-0015 distribution, ADR-0016 identity, ADR-0017 revision, ADR-0018 contracts, ADR-0019 IPC, ADR-0020 permissions, ADR-0021 SQLite schema, ADR-0022 migrations, ADR-0023 evidence details, ADR-0024 jobs, ADR-0025 outbox, ADR-0026 errors, ADR-0027 service auth, ADR-0028 threat model, ADR-0029 vector, ADR-0030 AI tools, and ADR-0032 contract validation. ADR-0032 specifically proposes a future standards-compliant Draft 2020-12 validator in the TypeScript foundation and separate Python evaluation.

## O. Security, privacy and licensing findings

- Read-only source inspection remains the default; path access requires project/folder grant and capability checks.
- Cross-project access, revoked/expired grants, missing capabilities and unapproved Jira writes fail closed in synthetic policy fixtures.
- Privileged IPC requests are closed schemas with strict version matching and unknown-field rejection.
- Evidence must retain provenance, revision/snapshot context, freshness and verification status; AI inference cannot silently become observed fact.
- Redaction metadata and privacy boundaries are represented in the contracts; secrets must not be stored in SQLite settings or exposed to optional AI context.
- AI is optional, local-first operation must remain available, and no paid API is mandatory.
- Neo4j, Qdrant, custom vector engines, local models, Docker/desktop packaging and future commercial distribution require version-specific license review. No license conclusion is claimed for an unselected version or model.

## P. Scope recommendation for Phase 0.2

The historical Phase 0.2 label is already complete in this repository; no Phase 0.2 work was started by R1. If “next increment” is intended, the recommended scope is a separately approved contract-foundation slice: standards-compliant validation selection, typed contract adapters, pure grant/path policy, job/evidence transition helpers, and fixture-driven tests only. Keep SQLite runtime integration, Electron, FastAPI/NestJS, AI, Jira, graph/vector services and production workers out of that slice unless separately approved.

## Q. Final Git evidence

At report drafting time the branch was `feature/DEVATLAS-003-data-contracts`, HEAD was `a24ced6198d9f1a0d9e6457911af55b8d97540ef`, and the working tree contained only the remediation changes listed in section J. Before commit, the last previously observed remote feature SHA was `a24ced6198d9f1a0d9e6457911af55b8d97540ef`; `origin/dev` was `8d9aae787dd36aee5a2790193474cf4f64a99612`. The environment could not resolve `github.com` during the remote query, so push verification is recorded in the final update to this section after the authorized push attempt.
