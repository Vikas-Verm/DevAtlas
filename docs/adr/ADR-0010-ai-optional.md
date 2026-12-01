# ADR-0010 — Optional AI and graceful degradation

- Date: 2026-12-01
- Status: ACCEPTED PRODUCT CONSTRAINT; technical implementation proposed
- Context: DevAtlas must remain useful without paid APIs, installed models or external transmission.
- Alternatives: mandatory cloud LLM; mandatory local model; deterministic core with optional local AI.
- Decision: deterministic mode is the product floor; embeddings, RAG, LangGraph, agents, MCP and LLMOps are optional staged capabilities.
- Rationale: privacy, cost control and evidence quality.
- Evidence: blueprint, `docs/AI_ENGINEERING_ARCHITECTURE.md`.
- Consequences: AI outputs require citations, budgets and human approval.
- Security implications: redaction, allowlists and outbound deny-by-default.
- Resource implications: model storage/compute is opt-in.
- Affected feature IDs: 5.x, 39.x, 40.x, 41.x, 42.x, 43.x and 44.x.
- Owner approval: product constraint accepted; implementation details pending.
