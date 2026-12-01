# Optional Jira integration specification

Status: proposed; no real Jira connection is authorized or implemented in Phase 0.1. Scope: 45.01–45.32, proposed primary phase 13.

## Boundaries and ownership

The Jira adapter owns transport, authentication capability detection, pagination, rate-limit handling, retries and remote cursors. The core owns normalized local ticket records, provenance, revision links, cache freshness, manual tickets and audit records. Jira remains the system of origin for imported remote fields; DevAtlas owns local evidence links and derived mappings.

Suggested normalized record: `connectionId`, `provider`, `baseUrl`, `projectKey`, `remoteId`, `issueType`, `summary`, `description`, `acceptanceCriteria`, `status`, `sprint`, `parentId`, `commentRefs`, `attachmentRefs`, `remoteUpdatedAt`, `localObservedAt`, `sourceRevision`, `freshness`, `redactionState` and `evidenceIds`. Every field records whether it is remote, derived or manually entered.

## Security and privacy

Use the OS credential store; never persist tokens in project files, SQLite plaintext or logs. Scope connections to explicitly selected projects. Use least privilege and read-only credentials first. Writes (45.28) require an explicit capability, user authorization, a rendered diff/preview, confirmation, idempotency key and an audit result. No automatic transitions or publishing. Ticket content is not sent to external AI by default; redaction and outbound policy apply before any optional model call.

## Sync and failure behavior

Use paginated reads, bounded retries with backoff for rate limits/transient errors, incremental cursors, attachment size limits and cancellation. A failed refresh preserves the last cache with `stale` and an error reason. Offline mode permits local reading and manual ticket management. Permission failures are distinct from not-found and unsupported capability. Conflicts show remote/local versions and require review.

## Contract and acceptance tests

Synthetic responses must cover Cloud/Data Center capability differences, pagination, rate limits, malformed payloads, project escape, cache freshness, offline state, redaction, mapping, write preview and audit. Integration tests against Jira require a separately authorized test instance and verified API/auth/version compatibility; they are not part of this task.

## Adapter and lifecycle shape

The manual adapter is always available and stores locally entered tickets. Cloud and Data Center adapters implement the same normalized contract but advertise provider capabilities. A local cache owns freshness and stale state; an OS credential provider supplies secrets; a scheduler requests incremental sync; a change-preview service prepares writes; an audit trail records authorization and result. Ticket-to-branch, commit and evidence mappings remain local derived links. No real Jira connection is made in this task.

## Phase 0.3 contracts

Conceptual interfaces are `ManualTicketProvider`, `JiraCloudProvider`, `JiraDataCenterProvider`, `CredentialProvider`, `TicketSyncJob`, `TicketSnapshot`, `TicketRevision`, `TicketChangePreview`, `TicketWriteApproval` and `TicketWriteResult`. A connection has local connectionId, provider, scoped project keys, capability set and secure credentialRef; credentials never appear in ticket payloads. A sync records lastSuccessfulSync, cursor, remoteVersion, localObservedAt, freshness, staleReason and redactionState. Writes require a version-bound preview, explicit Jira-write capability, approval actor/evidence, idempotency key and audit result. Manual workflows remain available without Jira.
