# Permission and capability model

Status: proposed; enforcement is not implemented.

Capabilities: workspace selection, read-only discovery, file metadata, source content, Git metadata, authorized remote fetch, local command, test execution, debugger attachment, runtime instrumentation, database connection, external integration, Jira read, Jira write, AI context and external export.

Each grant has grantId, workspaceId, projectId, scoped root/resource, capability, grantedAt, optional expiresAt, revokedAt/state, grantedBy and approvalEvidenceId. Defaults are deny. Capability checks occur at the operation boundary and are independent of schema validation.

Containment requires canonicalization, component-aware relative-path resolution, symlink policy, platform case/Unicode handling and a second check immediately before opening/launching. Prefix comparison alone is insufficient. Revoked/stale grants fail closed. Cross-project IDs, UNC paths, drive paths, absolute paths, replacement races and missing roots require explicit tests.
