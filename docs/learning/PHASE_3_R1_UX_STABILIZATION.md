# Learning Note: Phase 3 R1 Architecture Explorer

## What changed

The explorer separates three concerns:

1. Evidence grouping turns authorized source facts into logical modules. A path/name heuristic may classify a file, but it cannot create a relationship without a supported import or route fact.
2. Layout turns modules and relationships into readable coordinates. Domain rows and layer columns are deterministic, so the same snapshot produces the same picture.
3. The renderer presents graph and table views over the same snapshot. Selection, tracing and the inspector are projections of that state rather than a second source of truth.

This separation keeps UI improvements from changing analysis semantics and makes incomplete acquisition visible instead of silently filling gaps.

## Read and trace exercise

Start with `apps/desktop/src/renderer/architecture-modules.ts`. Trace one source file through classification, grouping and relationship construction. Then inspect `architecture-layout.ts` and answer:

- Why does a non-adjacent edge need a corridor?
- What does `fullyFits` mean when the graph is intentionally kept readable?
- Which values come from evidence and which values are presentation-only?

Finally follow one selected module in `App.vue` from graph click to inspector content and compare it with the same row in Table view.

## Small exercise

Add a synthetic file under a new domain using an already-supported layer name. Predict its module key and expected row before running the architecture tests. Add one test for the prediction. Do not add a relationship unless the fixture contains an actual supported import or route fact.

## Quiz

1. Why is `Other` safer than guessing a business responsibility?
2. Why are import edges described as dependencies rather than function calls?
3. What should the UI say when only 11 of 13 eligible files were analyzed?
4. Why is a readable wide graph allowed to require panning?
5. Which boundary prevents a monitored project from being modified?

Answers: preserve ambiguity; static imports do not prove runtime calls; report partial coverage; readable labels are preferable to shrinking below the minimum; the read-only authorization/source boundary.

## Active recall plan

- Day 1: redraw the data flow from evidence to module to layout to inspector.
- Day 3: explain adjacent versus corridor routing without looking at the code.
- Day 7: implement the small exercise and add its regression test.
- Day 14: compare Graph and Table behavior for one multi-domain fixture.
- Day 30: explain why this release does not claim runtime behavior or Release 2 inference.

Tutor prompt: “Give me a new small TypeScript fixture with two domains, one shared helper and one unsupported pattern. Ask me to predict the modules, edges, partial-coverage message and table rows, then grade my answer against the authorized evidence.”

## R2 focused concepts

Trackpad zoom is a coordinate-transform problem: preserve the content point under the gesture focal
point while changing scale, then clamp scale before updating pan. Two-finger navigation is a bounded
wheel-delta translation, not a browser-page scroll. Responsive toolbars are a min-width/flex-wrap
problem in the central pane, not a window-wide fixed-width problem. Multi-batch indexing is a queue and
revision-coherence problem: progress is useful only when every published fact shares the same authorized
snapshot.

Code-reading exercise: trace `handleArchitectureWheel` from a `WheelEvent` to `architecturePan` and
`architectureZoom`; identify which branch handles pinch and which handles pan. Then read
`services/core-engine/src/source-analysis.ts` and explain why a 32-file authorization cap is different
from a parser deadline.

Independent exercise: create a 40-file fixture across four domains, write a deterministic fair-batch
selector that returns at most eight files, and prove that revoking the grant prevents publication. Do not
read source from a real repository.

Interview questions: How do you avoid page zoom? What makes a popup collision-aware? Why must a batch
cursor carry a snapshot ID? Why is `unobserved` not the same as `unsupported`? What does a coherent
cross-batch edge require?

Spaced revision: Day 1 derive focal-point zoom; Day 3 explain flex wrapping at a resized Inspector; Day 7
trace coverage counters; Day 14 design cancellation/revocation for a queued batch; Day 30 defend why a
bounded multi-batch plan is not unrestricted acquisition.

## R3 learning notes

Zoom is a coordinate transform, not only a scale number: for a cursor-centered
gesture, first map the focal point into content coordinates, then recompute pan
after applying the new scale. Keep the readable default separate from the
minimum interaction scale so a wide graph can be explored without making its
initial labels tiny. Popup stacking is a CSS contract: an undefined custom
property invalidates the background declaration, so z-index cannot repair a
transparent surface.

Secure source access is capability-scoped. A relative path in a fact is not
permission to read it; the trusted core must revalidate the opaque entry,
project, snapshot, revision, grant and content hash at the moment of bounded
acquisition. A viewer therefore needs a separate contract and approval rather
than a convenient renderer `readFile` method.

Code-reading references: `architecture-layout.ts`, the R3 popup styles and
`docs/P3_R1_R3_SECURE_SOURCE_VIEWER_SPEC.md`, together with ADR-0045 and
`services/core-engine/src/source-analysis.ts`.

Independent exercise: derive the pan correction for a zoom gesture at a point
30% across a canvas, then explain why a `.75` clamp made pinch-out a no-op.
Interview questions: where is the trust boundary for source bytes; why is
z-index insufficient for an invalid background; and which identity must a
source result match before publication? Active recall: review today, then Day
1/3/7/14/30.
