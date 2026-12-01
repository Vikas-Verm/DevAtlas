# Versioned data contracts

Status: Phase 0.3 specification. Contracts use JSON Schema Draft 2020-12. The lightweight validator enforces the subset documented in `scripts/validate_phase03.py`; it is not a complete JSON Schema implementation. TypeScript and Python bindings are future generated/handwritten views of the same schemas.

Every privileged request uses a versioned envelope and contextual authorization is separate from syntactic validation. A valid path or project ID does not grant access.

Schemas live in `specs/contracts/v1/`. Required fields, enum values, bounds, examples and invalid examples are included in the contract files. Unknown fields are rejected at privileged boundaries unless a contract explicitly permits extension data.

Compatibility policy: additive optional fields are compatible within a major version; removing/renaming required fields or changing enum meaning requires a new major version. Payloads carry `schemaVersion`. Transport and domain contracts version independently.

Contract families: RequestEnvelope, ResponseEnvelope, ErrorEnvelope, WorkspaceDescriptor, ProjectDescriptor, RepositoryDescriptor, FolderGrant, SourceLocation, RevisionReference, SourceSnapshot, EvidenceRecord, JobRequest, JobStatus, JobEvent, CancellationRequest, ServiceHealth, ProjectionStatus, PermissionDecision, AuditEvent and RedactionMetadata.
