# Task #019 completion report — Application discovery and contextual engineering help

## Scope and baseline

Task #018 is merged into `origin/dev` at `d684a58` (the merge includes the R1 IPC correction).
Task #019 is implemented on `feature/DEVATLAS-019-application-discovery` for feature IDs **2.11,
2.12, 2.13 and 2.14**. The existing feature register entries remain PLANNED until owner desktop
acceptance is completed; this report does not promote them to VERIFIED.

## Implementation

- `services/core-engine/src/parser-adapters.ts` now emits bounded application syntax facts for
  Express application/router factories, literal route methods and paths, router mounts, middleware
  arguments, conservative Controller/Service name heuristics and supported TSX/JSX components.
- `services/core-engine/src/application-analysis.ts` reuses explicit source authorization, native
  acquisition and the parser worker. It composes a route prefix only for one static mount and
  retains project, snapshot, revision, relative path, span, observed/inferred status, detection
  reason and limitations.
- `apps/desktop/src/main/workspace-ipc.ts`, `main.ts`, `preload.cts` and `renderer/env.d.ts` add
  allowlisted application authorization and analysis calls with the existing trusted sender/frame/
  origin and strict payload checks.
- `apps/desktop/src/renderer/App.vue` adds an Application tab, explicit Analyze/Reanalyze actions,
  bounded searchable evidence rows, counts and Inspector metadata without redesigning accepted
  workspace tabs/layout.
- `apps/desktop/src/renderer/terminology.ts` adds deterministic local explanations for application,
  dependency and route terminology.

## Supported and unsupported patterns

Supported: `express()`, `express.Router()`, literal GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS/ALL
registrations, literal router mounts, identifier middleware references, route middleware arguments,
inline middleware candidates, Controller/Service suffix heuristics, and uppercase TSX functions or
classes containing JSX. Route prefixes compose only for an unambiguous static mount.

Unsupported or explicit limitations: dynamic/computed paths and methods, arbitrary `object.get`
calls, runtime route reachability, middleware effectiveness, semantic controller/service resolution,
Vue SFC syntax, framework mounting behavior and runtime endpoint verification. No API route is
presented as operational merely because it is declared.

## Security evidence

Application analysis requires separate explicit authorization and trusted entry IDs. It reuses the
existing descriptor-relative native source path, hard-link/symlink rejection, root/revision checks,
worker isolation, 128 KiB/file, 512 KiB aggregate, 32-file, 2-second and concurrency-1 budgets.
No raw source, absolute paths, credentials or arbitrary filesystem lookups are returned. Revocation,
cancellation and stale-result handling remain delegated to the existing source-analysis service.

## Verification

- Baseline verified: `origin/dev` at `d684a58`; no merge into `dev` performed on this branch.
- Environment: Node.js 20.19.0 observed (24.15.0 unavailable), pnpm 11.25.0.
- Targeted core tests after implementation: **65 passed** across 11 files, including exact synthetic
  Express route/middleware/controller/service/TSX evidence and revocation behavior.
- Targeted desktop tests: **16 passed** across 4 files, including trusted application IPC request
  construction and handler integration.
- Full `pnpm check`: **exit 0**, with the preserved suites plus new coverage totaling **129 tests**:
  Python 26, configuration 2, design tokens 3, contracts 3, module registry 3, Express fixture 11,
  core engine 65 and desktop 16.
- Fresh committed worktree at `39a7541`: `pnpm install --frozen-lockfile` exit 0 and `pnpm check`
  exit 0 with the same 129-test result.
- Electron smoke: **verified**. A fresh disposable user-data directory launched the app and reported
  `coreState: "READY"` with `authorizeApplicationAnalysis` and `analyzeApplication` exposed. This
  was a bridge/readiness smoke, not full interactive Application-tab acceptance.
- Interactive Electron application-tab acceptance: **NOT VERIFIED** in this environment.
- Linux native CI: **NOT OBSERVED**; no new CI success is claimed.
- Node.js 20.19.0 was observed; requested Node.js 24.15.0 was unavailable. pnpm 11.25.0 was used.

## Owner testing

Use a disposable project containing `src/server.ts` with `express()`, `express.Router()`,
`router.get('/users', auth, listUsers)`, `app.use('/api', router)`, `app.post('/health', health)`,
one dynamic route, `UserController`, `UserService`, and a `src/view.tsx` component. Connect the
folder, open Structure, click **Analyze application**, approve authorization, and verify `/api/users`,
`/health`, middleware order, inferred controller/service rows, and the TSX component. Confirm dynamic
paths are not fabricated, select a row in Inspector, use Reanalyze, then disconnect and confirm
results are cleared or unavailable.

## Learning

See [PHASE_2_019_APPLICATION_DISCOVERY.md](/Users/apple/Desktop/DevAtlas/docs/learning/PHASE_2_019_APPLICATION_DISCOVERY.md)
for route composition, middleware order, static-versus-runtime evidence, component detection and
owner exercises.

## Handoff

Task #020, runtime tracing, database discovery, Neo4j, vectors, RAG, AI, Jira and unrelated UI work
are not included. Implementation commit: `39a7541`; the clean-checkout validation was performed at
that SHA.

## Publication

- Implementation SHA: `39a7541`.
- Push command: `git push origin feature/DEVATLAS-019-application-discovery` — **succeeded**.
- Remote branch tip accepted by that push: `03749c555ff3f92d8de184a0152ad8cd7d5b1a5a`.
- GitHub Actions: **NOT OBSERVED**.
- No merge into `dev` was performed and Task #020 was not started.

## R1 evidence table correction

### Confirmed cause

The application-analysis contract emits `evidenceKind` (`ROUTE`, `MIDDLEWARE`, `CONTROLLER`,
`SERVICE`, `FRONTEND_COMPONENT`, `APPLICATION`, `ROUTER`, `MOUNT`). The renderer’s
`ApplicationEvidenceRow` incorrectly read `row.kind`, which is not present in the trusted response.
This caused blank Kind cells and blank Inspector labels even though parser and service evidence was
present. No parser or authorization data was lost.

### Correction

- Added exhaustive `evidenceKind` → human-readable mapping with an explicit unknown/missing fallback.
- Added `MOUNT` records to the application result so router mounts are not silently dropped.
- Added route-aware middleware method/path fields.
- Replaced combined columns with **Kind | Function / Name | HTTP Method | Route | Source**.
- Handler and middleware references now appear in Function / Name; route paths and methods are
  separate; non-applicable fields display `Not applicable` and unresolved compositions are explicit.
- Added a real evidence-kind filter, broader search fields, matching counts, tooltips and compact
  five-column sizing with independent horizontal/result scrolling.
- Inspector now shows applicable method, declared/composed route, handler, scope/order, full source,
  observed/inferred classification, readable detection explanation and limitations. Revision hashes
  remain shortened visually with the full value available by tooltip.

### Counting conventions

Route registrations count recognized literal method/path calls. Unique endpoints deduplicate the
effective method plus composed-or-declared path. Middleware counts registration occurrences, not
unique names. Controller, service and component counts count evidence records. Total evidence rows
include routes, middleware, controller/service/component declarations, applications, routers and
router mounts. Filtering never changes summary counts.

### R1 verification

Focused native application tests assert `GET /health`, `GET /api/users`, `POST /api/users`,
`GET /admin/status`, `authenticate`, `validateUser`, handler names, `UserController`,
`UserService`, `UserCard`, router mount evidence and exclusion of dynamic routes and unrelated
`cache.get`. Core and desktop suites remain green. Interactive Electron screenshots at 1280×800 and
1440×900, Linux CI and owner GUI acceptance are **NOT VERIFIED** in this environment.

### R1 final validation

- `pnpm check`: **exit 0**; 129 tests passed across the preserved Python, package, fixture, core and
  desktop suites (Python 26, configuration 2, design tokens 3, contracts 3, module registry 3,
  Express fixture 11, core engine 65, desktop 16).
- Targeted core/desktop validation: **81 tests passed** (65 core, 16 desktop).
- Electron bridge smoke: **passed** using a fresh disposable user-data directory. The bridge reported
  `available: true`, `coreState: READY`, and the application-analysis authorization and analysis
  methods. This does not establish interactive visual acceptance.
- Clean committed-worktree validation: **NOT VERIFIED after the R1 commit**; the earlier clean-checkout
  result was at the pre-R1 implementation SHA and is retained as historical evidence only.
- Interactive Electron screenshots at 1280×800 and 1440×900, Linux CI, and owner GUI acceptance remain
  **NOT VERIFIED** here. Node.js 20.19.0 was available; Node.js 24.15.0 was unavailable. pnpm 11.25.0
  was used.

The R1 correction is intentionally limited to evidence projection, table usability, and Inspector
presentation. No new filesystem access or semantic-analysis capability was introduced.

### R1 publication

- Focused implementation commit: `bd8befc9a34331422959b08add01ca1ece7b9396`.
- Push verification: `git push origin feature/DEVATLAS-019-application-discovery` succeeded and
  reported the remote branch advancing to `bd8befc9a34331422959b08add01ca1ece7b9396`.
- No merge into `dev` and no Task #020 work were performed.
