# ADR-0040: Synthetic Express fixture boundary

Status: Accepted for Task #005 / Phase 0.5

## Decision

Keep the Express project under `fixtures/express-demo` as a separate workspace package with in-memory repositories, deterministic promise barriers and no production-service imports. Root commands delegate to the package. A disposable Git generator requires an explicit empty destination and configures identity locally.

## Rationale

The fixture supplies stable route, middleware, source-map and revision evidence for later DevAtlas work without connecting to real repositories or services. The intentional audit ordering bug is preserved as a deterministic educational scenario and is tested as an expected failure response.

## Consequences

The fixture is executable evidence of the fixture itself, not implementation of DevAtlas indexing, tracing or dashboard functionality. Runtime route behavior can exceed what a literal-only static extractor can prove.
