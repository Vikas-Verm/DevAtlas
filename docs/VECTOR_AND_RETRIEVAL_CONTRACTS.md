# Vector and retrieval contracts

Status: future design; no vectors or embeddings implemented.

The custom Python/NumPy engine will expose create collection, insert, batch insert, metadata update, delete, exact similarity search, filtered search, persist, restore, rebuild and benchmark. Records carry vectorId, dimensions, dtype, distance metric, embedding model/version, chunking version, project, revision and source reference. Incompatible dimensions or model spaces are rejected.

Qdrant implements an equivalent logical adapter with project/revision metadata and rebuild status. Exact cosine/dot/L2 search is the correctness reference; HNSW is an approximation-learning benchmark. Retrieval results include resultId, score, source reference, revision, evidence IDs, retrieval method, filter and freshness. Full-text, vector, graph, hybrid and reranked results retain citations.
