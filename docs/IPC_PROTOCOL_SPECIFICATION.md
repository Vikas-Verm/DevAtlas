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

Timeouts, cancellation and bounded retries are explicit. Queues apply backpressure; delayed/duplicate events are deduplicated by event ID and ordered by sequence where possible. Revoked grants are checked at use time, not only at request creation. There is no generic executeAnyCommand, readAnyFile, arbitrary SQL or unrestricted network channel.
