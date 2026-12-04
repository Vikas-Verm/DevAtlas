# Phase 2.016 learning — language and framework adapters

Task #016 adds deterministic classification on top of the authorized bounded observation boundary. It does not execute project code, install dependencies, read arbitrary source, or claim runtime framework usage.

## Concepts in this implementation

- `services/core-engine/src/discovery-policy.ts` is the shared strategy configuration for Quick (4), Standard (8) and Deep (12) bounded discovery. The same effective depth is sent to Observe and Structure.
- `services/core-engine/src/language-framework-adapters.ts` contains typed adapter evidence with schema version `1.0`, adapter identity, status, relative evidence path and a reason. Extension mapping is a heuristic; it is not semantic parsing.
- `services/core-engine/src/observations.ts` records extension evidence during the native walk and parses only the approved bounded manifests. Framework results mean a dependency was declared, not that the framework is running.
- `apps/desktop/src/main/workspace-ipc.ts` validates optional legacy Observe depth and required Structure depth before invoking trusted services. `preload.cts` exposes typed methods only.

## Adapter and strategy patterns

An adapter owns one input format or evidence policy and returns the same versioned evidence shape. The strategy is selected by the validated depth policy and manifest kind, rather than by renderer-provided arbitrary behavior. Unknown and unsupported values remain explicit.

## Safe parsing and regression testing

Manifest reads retain existing 64 KiB per-file and 512 KiB aggregate budgets. `services/core-engine/tests/language-framework-adapters.test.ts` checks deterministic ordering, supported/unknown/unsupported language states and declared-framework limitations. `apps/desktop/tests/workspace-ipc.test.ts` exercises real native Observe and Structure sequentially and compares root-excluded counts at equal depth.

## Exercises and interview questions

1. Add a synthetic `.svelte` file. Should it be `UNKNOWN` or `UNSUPPORTED`, and what evidence path should be retained?
2. Add a dependency not in `frameworkDependencies`. Explain why the result must not say the framework is running.
3. Change the pending Structure depth without pressing Refresh. Which IPC call should occur?
4. Why must Observe and Structure receive the same effective depth to compare counts?
5. How would you test a malformed `package.json` without logging its contents?

Answers: 1) `UNKNOWN` unless an explicit policy classifies it unsupported; 2) manifest declaration is not runtime evidence; 3) no scan occurs; 4) different limits produce different eligible path sets; 5) use a disposable bounded manifest and assert status/error codes only.
