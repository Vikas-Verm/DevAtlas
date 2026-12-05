# Task #017-R3 completion report — Symbol Explorer layout and evidence-backed explanations

## Scope and confirmed layout cause

R3 continued on `feature/DEVATLAS-017-r1-secure-source-symbol-explorer` without changing the
accepted workspace or native security policy. The Structure view had four logical children—header,
summary, tabs and content—but its grid declared only three rows. The fourth child therefore created
an implicit row, while the content container also mixed navigation and scrolling. This produced the
large blank area and unstable tab/panel sizing reported by the owner.

## Corrections

- `apps/desktop/src/renderer/App.vue` now uses explicit rows for header, summary, a non-growing
  36–44px tab strip and the remaining content area. The tab strip is directly below the summary;
  only the tree or symbol result region scrolls. The Symbols tab is hidden before authorization,
  becomes visible and active only after authorization succeeds, and supports explicit Reanalyze.
- Symbols now use a bounded table layout with fixed headings, aligned columns, readable rows,
  matching-result counts, filters, clear filters, loading/partial/blocked states and selected-row
  styling. The existing Inspector displays selected symbol metadata and a deterministic
  “What this declaration does — syntax evidence” explanation.
- `services/core-engine/src/parser-adapters.ts` adds optional additive syntax facts: parameters,
  explicit modifiers, body/empty-body state, return syntax categories, enclosing class and class
  member count. No source text, literal values or runtime/business claims are returned.
- Parser regression coverage now verifies class/member, parameter, enclosing-class and return
  syntax facts while preserving the existing no-source-leakage assertion.

## Security and behavior

Authorization remains separate and explicit. Switching tabs performs no reads. Refresh clears old
symbol evidence and requires reanalysis. Project switching, disconnection and revocation retain
the existing scoped cleanup. Native hard-link rejection, safe partial results, identity checks,
worker limits and fatal fail-closed behavior are unchanged. Semantic analysis, API routes and
dependency resolution remain out of scope.

## Verification

- Targeted core-engine tests: **61 passed**.
- Targeted desktop tests: **16 passed**.
- Full `pnpm check`: **125 tests passed**; blueprint/spec validation, formatting, lint,
  typecheck, native helper build, parser worker copy and workspace builds passed.
- Electron launch was attempted with a disposable user-data directory. It failed before launch
  because ports 5173–5192 were occupied (`No available loopback port in 5173-5192`). Therefore
  screenshots, computed bounding rectangles, 1280×800/1440×900 behavior and live tab/Inspector
  interaction are **NOT VERIFIED**.
- Linux native CI and remote CI were not observed in this environment; owner-reported prior
  Linux acceptance is preserved as prior evidence, not newly executed R3 evidence.

## Owner manual verification

Use a disposable synthetic project containing a class, an empty method and an exported function.
Open Structure and confirm only Structure is shown initially. Click Analyze symbols, approve the
explicit authorization, then verify the Symbols tab appears with the actual counts and aligned
table. Select a symbol and confirm the Inspector shows its relative file, span, parser version and
syntax-only explanation. Refresh Structure and confirm symbol evidence is cleared until Reanalyze.
Repeat at 1280×800 and 1440×900, and verify only the tree/table body scrolls.

## Handoff

- R3 implementation commit and remote SHA at implementation push: `b70b6a3`.
- The branch remains on `feature/DEVATLAS-017-r1-secure-source-symbol-explorer`.
- No merge into `dev` and no Task #018 work were performed.
