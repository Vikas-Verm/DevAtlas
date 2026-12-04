# Task #016 completion report — Language and Framework Adapters

## Scope and baseline

Task #016 implements feature IDs **2.02 Detect languages** and **2.03 Detect frameworks** from the approved Phase 2 plan. The branch is based on merged Task #015/R4 in `origin/dev` (`eb5dc7e2949da1efc8fedc905d527ef0bc8f3b99`). No Task #017 work was started.

## Implementation

- Shared `discovery-policy.ts` defines only depths 4, 8 and 12. Observe and Structure accept the same effective depth; existing callers without a depth retain the trusted Standard default of 8.
- `language-framework-adapters.ts` provides deterministic schema `1.0` evidence with adapter ID, project scope, relative evidence path, status and reason.
- Extension evidence covers JavaScript, TypeScript, Vue and Python, with explicit UNKNOWN/UNSUPPORTED outcomes for other extensions.
- Existing bounded `package.json`, `pyproject.toml` and `requirements.txt` reads feed framework evidence for Express, Vue, React, Angular, Quasar, FastAPI, Django and Flask. Results are dependency declarations only; runtime use is not claimed.
- The accepted workspace and Structure UI are preserved. The existing Inspector now shows compact adapter evidence alongside language/framework summaries.

## Security and limits

Native descriptor-relative traversal, scoped READ_SOURCE authorization, root identity checks, no-follow policy, exclusions, cancellation, revocation, 2,000-entry limit, 5-second deadline and manifest/native protocol budgets remain unchanged. No arbitrary source reads, execution, writes or network access were added.

## Verification

The real native helper and desktop IPC integration verify Observe and Structure sequentially at equal depth, compare root-excluded counts, accept depth 8 and reject a missing Structure depth. Adapter tests verify deterministic supported, unknown and unsupported results. Full test and clean-checkout results are recorded after final validation.

Current local validation on macOS ARM64 used Node `v20.19.0` (Node 24.15.0 was not active), pnpm `11.25.0` and the existing C compiler:

| Command | Result |
|---|---|
| `pnpm --filter @devatlas/core-engine test -- --run` | PASS; 49 tests |
| `pnpm check` | PASS; 112 tests total, exit 0 |
| Fresh detached worktree (`bc057f2`) install + `pnpm check` | PASS; 112 tests, exit 0 |
| Native Observe/Structure IPC integration | PASS; equal-depth counts matched and Structure depth 8 completed |
| Electron UI verification | NOT VERIFIED; launcher found no available loopback port in 5173–5192 |
| Linux native CI | NOT VERIFIED locally; no remote CI result observed |

The 112 tests are 26 Python specification tests plus 86 TypeScript tests: 49 core-engine, 15 desktop, 11 Express fixture, 3 contracts, 3 design tokens, 2 configuration and 3 module-registry tests. Existing 110 tests remain passing; two adapter tests were added. The native helper and desktop renderer were rebuilt by `pnpm check`.

CI and interactive Electron verification must not be inferred from unit tests; unavailable results remain explicitly NOT VERIFIED. The final implementation commit is `bc057f281d9c657b59eaa8292222e361179cf84d`, and the remote feature branch was pushed at that SHA. No GitHub Actions result was observed.

## Handoff

Recommended next task: Task #017 Parser and Symbol Extraction, pending owner approval. AST parsing, Tree-sitter, arbitrary source indexing and future graph/AI systems are outside this task.
