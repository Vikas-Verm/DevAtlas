# Threat model

Status: proposed; controls are not implemented. Method: STRIDE-oriented asset, boundary, abuse-case and mitigation review.

| ID | Threat / component | Mitigation and planned test | Status |
|---|---|---|---|
| T01 | Malicious repository | sandbox/read-only scan; fixture test | Proposed |
| T02 | Path traversal | canonical scoped path test | Proposed |
| T03 | Symlink escape | resolve-at-use and rejection test | Proposed |
| T04 | Filesystem race | open-handle/TOCTOU test | Proposed |
| T05 | Cross-project access | scope mismatch contract test | Proposed |
| T06 | Malicious IPC | schema/capability rejection test | Proposed |
| T07 | Renderer compromise | sandbox/context isolation review | Proposed |
| T08 | Arbitrary command | allowlist/approval test | Proposed |
| T09 | Shell injection | argv-only adapter test | Proposed |
| T10 | Malicious package scripts | no automatic install; policy test | Proposed |
| T11 | Local service request forgery | auth/origin test | Proposed |
| T12 | Service impersonation | session secret/identity test | Proposed |
| T13 | Credential leakage | OS store and redacted-log test | Proposed |
| T14 | Runtime payload exposure | size/redaction test | Proposed |
| T15 | Environment secrets | deny capture/export test | Proposed |
| T16 | Git credential exposure | CLI environment/redaction test | Proposed |
| T17 | Prompt injection in source | source treated as data test | Proposed |
| T18 | Malicious Jira attachment | metadata/size/isolation test | Proposed |
| T19 | Unauthorized Jira write | preview/capability test | Proposed |
| T20 | AI tool escalation | tool allowlist/approval test | Proposed |
| T21 | Agent loop | budget/retry/cycle test | Proposed |
| T22 | Resource exhaustion | bounded payload/job test | Proposed |
| T23 | Oversized trace | truncation/rejection test | Proposed |
| T24 | Unsafe export | scope/redaction test | Proposed |
| T25 | SQLite corruption | integrity/backup test | Proposed |
| T26 | Graph leakage | project-scoped query test | Proposed |
| T27 | Vector leakage | metadata filter test | Proposed |
| T28 | Stale grant | revoke-at-use test | Proposed |
| T29 | Unauthorized telemetry | outbound deny test | Proposed |
| T30 | Supply chain/update | lockfile/signature review | Proposed |

Residual risks include OS-level compromise, malicious dependencies before analysis, imperfect TOCTOU protection across platforms and future model behavior. These require implementation and security testing; none are marked verified.
