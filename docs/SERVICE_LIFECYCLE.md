# Optional service lifecycle

Status: proposed. Services are on-demand and never mandatory for deterministic operation.

| Profile | Required | Optional | Offline behavior |
|---|---|---|---|
| Minimal deterministic | Desktop/core, SQLite, local Git/test tools | Everything else | Fully supported |
| Graph intelligence | Minimal + Neo4j | AI/vector/Jira | Core continues; graph unavailable/stale |
| Vector learning | Minimal + Python/NumPy | Qdrant/models | Exact search remains available |
| RAG/GraphRAG | Minimal + embeddings + graph/vector profile | local model | Retrieval disabled explicitly when absent |
| Agentic AI | Minimal + local model/LangGraph | MCP/A2A | Structured deterministic workflow fallback |
| Full development | All explicitly enabled local profiles | Jira | Each service reports health/staleness independently |

Startup order is core storage → optional graph/vector stores → adapters/models → workflows. Shutdown is reverse order with cancellation and bounded grace periods. Health checks distinguish unavailable, degraded, stale, permission-denied and failed. Logs are redacted. Disk and memory budgets are checked before model/index startup. A service crash is isolated and never fabricates evidence.
