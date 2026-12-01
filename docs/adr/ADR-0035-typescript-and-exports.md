# ADR-0035: TypeScript module and package boundaries

- Status: ACCEPTED TASK #004 IMPLEMENTATION CHOICE
- Decision: strict TypeScript, NodeNext for Node packages, Bundler/ESM for the renderer, package exports and no compiler-only path aliases.
- Rationale: runtime-resolvable package boundaries and strong diagnostics.
- Evidence: `tsconfig.base.json`, package manifests and passing typecheck/build.
