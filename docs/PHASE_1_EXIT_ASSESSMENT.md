# Phase 1 exit assessment

Assessment date: 2026-12-04  
Baseline: `origin/dev` and this branch at `5861eed60821e17c3b6ef644ba60c7f737ed15ed` (merged Task #012/R1).  
Outcome: **CONDITIONAL — explicit restrictions and blockers**.

This is the predecessor assessment for the now-authorized Task #014 gate. Evidence from earlier owner demonstrations is distinguished from checks executed in each task; an automated test is not treated as proof of full desktop acceptance.

## Readiness decision

| Decision area | Result | Reason |
|---|---|---|
| Controlled local synthetic-project development | EVIDENCED | Workspace grants, persistence, bounded observations, registry validation and managed health process have implementation and automated evidence. |
| Expanded arbitrary source-code reads / AST indexing | BLOCKED | The complete walk is not descriptor-relative for every path component; ancestor replacement can remain a TOCTOU risk. Broader reads must fail closed until the Task #014 security gate is complete. |
| Production use | NOT VERIFIED | No production packaging, OS sandbox proof, broad platform matrix or release acceptance exists. |

## Phase 1 requirement matrix

| IDs | Assessment | Evidence and limitation |
|---|---|---|
| 1.01 | PARTIAL | Native folder selection and registration are implemented in `apps/desktop/src/main/workspace-ipc.ts`, `apps/desktop/src/renderer/App.vue` and workspace tests. Prior owner acceptance exists; current Electron smoke could not launch. |
| 1.02–1.10 | PARTIAL / NOT VERIFIED | Multiple-project and lifecycle behavior has focused evidence in Task #007–#009 reports, but optional repository integrations, imports, watchers and synchronization are not implemented as product functionality. |
| 1.11 | PARTIAL | Bounded observations in `services/core-engine/src/observations.ts` expose evidence-backed counts and manifest hints; this is not full project intelligence. |
| 1.12–1.13 | EVIDENCED | Transitional versioned JSON persistence and restoration tests exist; SQLite remains a future canonical-storage migration. |
| 1.14–1.15 | EVIDENCED | Resource limits, exclusion rules, cancellation, deadlines and concurrency tests exist in core-engine observation tests. |
| 1.16–1.17 | PARTIAL | Session lifecycle, scoped READ_SOURCE grants and revocation are tested; a complete live desktop restart matrix was not re-executed here. |
| 1.18 | PARTIAL | Observation exclusions and no source writes are implemented; complete product-level exclusion configuration remains future work. |
| 1.19 | NOT VERIFIED | Backup/restore is not implemented in this slice. |
| 1.20 | PARTIAL | Managed core-engine readiness is real and health-only; no project health claim is made. |
| 36.03 | PARTIAL | Secure desktop integration and optional AI-disabled defaults are evidenced; the broader AI engineering module remains planned. |
| 2.01–2.03 | PARTIAL | Bounded structure/language/framework hints are available through observations and supported manifests; they are not arbitrary source indexing. |
| 2.04–2.28 | NOT VERIFIED / PLANNED | AST, semantic analysis, symbol/dependency extraction, runtime learning, incremental indexing and coverage reporting remain Phase 2 work. |

All other Phase 1 catalogue entries remain PLANNED unless the repository contains independently scoped evidence. No status was promoted by this assessment.

## Security readiness

Confirmed in the implementation and tests: trusted Electron sender/frame/origin checks; context isolation, sandbox, disabled Node integration and web security; opaque scoped grants; workspace/project scope checks; explicit reconnect; revocation and cancellation checks; root `dev`/`ino` identity validation; component-aware containment; regular-file checks; descriptor-backed supported manifest reads with `O_NOFOLLOW`; unsupported safe-open adapters denied; manifest and traversal budgets; deadline/concurrency limits; and stale-result suppression.

The controls do not eliminate all TOCTOU risk. Task #014 now explicitly denies the bundled Node adapter because it still performs path-based directory traversal and lacks descriptor-relative operations for every component. `O_NOFOLLOW` protects the final opened component; it does not make ancestor-directory replacement safe. A future source reader must use descriptor-relative/no-follow operations for every component where supported, validate identities at access time, and disable the read path on platforms where that containment cannot be established. Adversarial macOS and Linux coverage is required before arbitrary source reads or AST indexing. This matches ADR-0045's fail-closed boundary.

No employer repositories were accessed. No source writes, network calls, AI calls or production services were used.

## Verification executed

- `pnpm install --frozen-lockfile`: exit 0, lockfile already up to date.
- `pnpm check`: exit 0; 26 Python tests and 67 TypeScript tests passed (93 total); blueprint reported 45 modules, 1,026 entries, 994 original IDs and 32 Jira IDs; spec validation reported 20 contracts.
- `DEVATLAS_ELECTRON_SMOKE=1 DEVATLAS_USER_DATA_DIR=<temporary> pnpm dev:desktop`: exit 1 in this environment because no loopback port was available in 5173–5192. Desktop smoke is **NOT VERIFIED**, not passed.
- Actual environment: `node --version` returned `v20.19.0` (the owner-specified 24.15.0 runtime was not active), pnpm `11.25.0`, Python `3.14.4`, architecture `arm64`.

## Required gate before Phase 2 source analysis

Task #014 should be a separately authorized security remediation gate: implement and test descriptor-relative, no-follow containment for the full bounded walk; reject unsupported adapters; test root/ancestor/file replacement and revocation during reads on macOS and Linux; and prove that failed checks publish no evidence. Only after that gate should bounded source-language and AST adapters be considered.

