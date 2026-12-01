# Security and privacy architecture

Status: proposed; controls are not runtime-tested in this documentation increment.

```mermaid
flowchart LR
  U[Untrusted renderer/source/Jira content] --> V[Validation + redaction boundary]
  V --> P[Preload allowlist]
  P --> M[Main process grants]
  M --> C[Core engine policy]
  C --> L[Local stores/processes]
  C -. approved redacted data .-> A[Optional AI]
```

| Boundary | Untrusted input | Permitted action | Required validation/failure |
|---|---|---|---|
| Renderer → preload | UI requests | Allow-listed typed calls | Schema/origin validation; reject unknown calls |
| Preload → main | Paths/commands | Scoped approved operations | Canonical paths, grant checks, explicit command approval |
| Main → core | Jobs/data | Bounded local workflows | Versioned contracts, correlation IDs, cancellation |
| Core → filesystem/Git | Project files/history | Read-only inspection by default | Symlink/path traversal and TOCTOU defenses |
| Core → subprocess | Arguments/env | Approved adapter execution | No shell interpolation, timeout, output limits, redaction |
| Core → AI | Evidence context | Redacted optional analysis | Outbound deny-by-default, citations, budget and approval |
| Core → Jira | Scoped ticket data | Read by default; previewed writes | OS credential store, least privilege, audit and project scope |
| Indexed source → agent | Embedded instructions | No authority | Treat content as data; never follow source instructions |

Threats include malicious dependencies, untrusted Git content, Jira attachments, prompt injection, secret leakage, command injection, symlink escapes, TOCTOU races and unauthorized exports. Mitigations include sandboxing, context isolation, IPC validation, canonical path checks, credential separation, redaction, bounded execution, local-only defaults and explicit human approval.
