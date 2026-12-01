# IPC protocol specification

Status: proposed; Electron is not implemented.

Initial allow-listed channels:

| Channel | Caller | Permission | Side effect |
|---|---|---|---|
| workspace.selectFolder | renderer | workspace selection | creates pending grant flow |
| workspace.list | renderer | session | read-only |
| workspace.get | renderer | workspace scope | read-only |
| workspace.revokeGrant | renderer | owner approval | revokes capability and audits |
| project.getSummary | renderer | project read | read-only |
| jobs.get | renderer | project read | read-only |
| jobs.cancel | renderer | job owner/capability | cancellation request |
| evidence.get | renderer | evidence scope | read-only |
| services.getHealth | renderer | session | read-only |

Main-to-core messages use a versioned envelope: protocolVersion, requestId, correlationId, operation, payload, timestamp, optional deadline, and either result or error. Events add sequence and cursor. Responses are bounded by byte/record limits. Malformed, incompatible or unauthorized messages are rejected and audited without exposing raw stack traces.

## Compatibility and negotiation

Requests use strict protocol major-version matching. A caller may send a negotiation request containing supported major/minor versions and capabilities; the core selects an explicitly supported version or returns `UNSUPPORTED` with supported versions. Privileged payloads are closed and reject unknown fields even when the envelope minor version is additive. Responses and progress events may add optional fields only when the receiving consumer declares tolerant reading; unknown enum values remain unsupported. Persisted event payloads retain their payloadVersion and require migration/adaptation before replay. Internal domain models are not exposed directly over IPC.

Valid example: a v1.1 response adds optional `warnings` to a v1 tolerant reader. Invalid examples: a v2 request sent to a v1 core, an unknown privileged field `executeAnyCommand`, or an unknown capability enum. These rules are specification-tested; actual Electron negotiation remains deferred.

Timeouts, cancellation and bounded retries are explicit. Queues apply backpressure; delayed/duplicate events are deduplicated by event ID and ordered by sequence where possible. Revoked grants are checked at use time, not only at request creation. There is no generic executeAnyCommand, readAnyFile, arbitrary SQL or unrestricted network channel.
