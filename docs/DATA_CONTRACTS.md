# Versioned data contracts

Status: Phase 0.3 specification. Contracts use JSON Schema Draft 2020-12. The lightweight validator enforces the subset documented in `scripts/validate_phase03.py` and `docs/CONTRACT_VALIDATOR_LIMITATIONS.md`; it is not a complete JSON Schema implementation. TypeScript and Python bindings are future generated/handwritten views of the same schemas.

Every privileged request uses a versioned envelope and contextual authorization is separate from syntactic validation. A valid path or project ID does not grant access.

Schemas live in `specs/contracts/v1/`. Required fields, enum values, bounds, examples and invalid examples are included in the contract files. Unknown fields are rejected at privileged boundaries unless a contract explicitly permits extension data.

Compatibility policy: additive optional fields are compatible within a major version; removing/renaming required fields or changing enum meaning requires a new major version. Payloads carry `schemaVersion`. Transport and domain contracts version independently.

Compatibility policy by contract kind: request contracts use strict version matching and closed privileged payloads; response contracts may be read by tolerant consumers for additive optional fields but unknown required semantics are rejected; event contracts use protocol version negotiation and sequence/capability checks; persisted records require explicit migration before a reader treats a new major version as current; internal domain models may evolve behind adapters but must map to a declared external contract. Unknown fields are rejected for privileged requests and accepted only where a tolerant response/event reader explicitly declares that behavior. Unknown enum values are treated as unsupported, never silently mapped. Unsupported protocol versions fail with `UNSUPPORTED` and advertise supported major/minor versions. Minor additive changes are forward-compatible only for tolerant readers; strict readers reject them until upgraded. Major changes require migration or an adapter.

Examples: a v1.1 response adding `warnings` may be consumed by a tolerant v1 reader; a v2 request is rejected by a v1 core; an unknown `capability` enum is rejected; a persisted v1 record is migrated before v2 use. These policies are specified and example-tested, not runtime-proven.

Contract families: RequestEnvelope, ResponseEnvelope, ErrorEnvelope, WorkspaceDescriptor, ProjectDescriptor, RepositoryDescriptor, FolderGrant, SourceLocation, RevisionReference, SourceSnapshot, EvidenceRecord, JobRequest, JobStatus, JobEvent, CancellationRequest, ServiceHealth, ProjectionStatus, PermissionDecision, AuditEvent and RedactionMetadata.
