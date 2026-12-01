# DevAtlas AI Engine boundary

This directory is reserved for the optional Python/FastAPI AI service. It will progressively host local embeddings, the custom NumPy vector database, Qdrant and Neo4j-assisted retrieval, RAG, GraphRAG, LangGraph, multi-agent workflows, MCP/A2A boundaries, local model adapters and LLMOps evaluation.

Task #004 intentionally does not create a service, install AI dependencies, download models or expose a fake health endpoint. The service remains optional; the deterministic core and no-LLM operation must remain usable without it.
