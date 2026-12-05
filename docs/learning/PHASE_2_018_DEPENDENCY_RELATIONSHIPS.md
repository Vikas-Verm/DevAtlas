# Phase 2.018 — Dependency relationships

## Core concepts

`services/core-engine/src/parser-adapters.ts` records syntax facts for ES imports, re-exports,
CommonJS `require` calls, exported declarations and syntactic call sites. The facts use the
existing bounded parser worker and contain no source text. `dependency-analysis.ts` reuses explicit
source authorization and resolves relative specifiers only against the current validated
`ProjectStructureSnapshot`.

The result is a directed evidence graph: every relationship retains its source file, target,
relationship type, source span, revision hash, resolution status and limitations. A relative import
with one snapshot candidate is `RESOLVED_INTERNAL`; a package specifier is `EXTERNAL`; ambiguous
and unsupported targets remain unresolved. This is static syntax evidence, not semantic analysis
or a runtime call graph.

## Exercise

Create a disposable project with `src/a.ts` importing `./b`, importing `react`, requiring `pkg`,
re-exporting `./b` and calling `service.start()`. Predict the exact relationship types and statuses,
then compare them with the Dependencies tab. Add two current snapshot candidates for an extensionless
specifier and explain why the result becomes `AMBIGUOUS` rather than inventing a target.

## Interview questions

1. Why must dependency resolution use the validated snapshot instead of probing arbitrary paths?
2. How can a circular dependency be represented without executing the project?
3. Which facts are still needed before a syntactic call site can become a semantic call-graph edge?

## References

- `services/core-engine/src/parser-adapters.ts`
- `services/core-engine/src/dependency-analysis.ts`
- `services/core-engine/src/source-analysis.ts`
- `apps/desktop/src/main/workspace-ipc.ts`
- `apps/desktop/src/renderer/App.vue`
- `services/core-engine/tests/dependency-analysis.test.ts`
