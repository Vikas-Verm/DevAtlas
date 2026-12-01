# Projection consistency model

Status: proposed.

SQLite canonical mutations and projection_outbox events are written in one transaction. Consumers use at-least-once delivery, eventId deduplication, entity/revision checks, checkpoints and bounded retries. Exactly-once delivery is not claimed. Duplicate, delayed and out-of-order events are safe through idempotent upserts and revision guards.

Outbox fields: eventId, projectId, entityId, revisionId, projection, eventType, sequence, payloadVersion, deliveryState, attempts, nextAttemptAt and lastError. Neo4j/Qdrant unavailability leaves PENDING/FAILED records and a user-visible stale state. Project deletion tombstones or removes derived data only after canonical deletion policy succeeds. Full rebuilds use a new projection version and publish status after completion. Temporary inconsistency is not canonical data loss.
