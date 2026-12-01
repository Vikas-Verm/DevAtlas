# Evidence model

Status: proposed; no runtime evidence store exists.

Evidence dimensions are independent: provenance (producer/source), verification status, freshness, coverage, availability and redaction. Types are OBSERVED_RUNTIME, STATIC_ANALYSIS, HISTORICAL, HUMAN_CONFIRMED, INFERRED, PROPOSED_CHANGE, UNTESTED and UNAVAILABLE. An inference cannot transition itself to observed.

An Evidence Record contains evidenceId, workspace/project/repository scope, revisionReference, evidenceType, producer and version, observedAt, sourceLocation, relatedEntityIds, supportingEvidenceIds, coverage, verificationStatus, freshness, redactionMetadata, integrityDigest, limitations and supersedes. Historical records remain addressable. New revisions make dependent evidence stale; invalidation is reserved for corruption or revoked authority.

Access and export require project scope and capability. Redaction is recorded, not implied. AI findings must cite evidence IDs and preserve uncertainty. Valid example: a runtime exception with trace ID, source line and revision. Invalid example: “bug fixed” inferred from a code diff without execution evidence.
