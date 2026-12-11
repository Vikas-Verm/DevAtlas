# P3-1 Release 1 R3 — secure source navigation specification

Status: proposed, separately reviewable; not implemented in R3.

## Scope and feature mapping

Feature 4.19 currently remains `PLANNED`. The R1 architecture Inspector may show
relative grouped source-file names and source locations already present in
authorized static evidence. It does not return source bytes to the renderer.
R3 therefore defines the smallest reviewable source-navigation increment without
silently converting the existing analysis grant into a generic file API.

The first implementation target is a read-only source pane for a selected,
already-authorized grouped file. Relationship evidence may optionally request a
line highlight. Module selection continues to show the module overview; a file
action is the explicit transition into source navigation.

## Existing boundary that must remain

The current path is `SourceAnalysisService.authorize` → opaque entry IDs from a
validated structure snapshot → `analyze` → native descriptor-relative helper →
bounded syntax-only parser. It is protected by ADR-0045, the trusted IPC sender
checks, project/session grants, snapshot identity, source revision identity,
revocation checks before/during/after acquisition, allowlisted extensions,
symlink/hard-link/special-file rejection, per-file and aggregate byte budgets,
worker deadlines and stale-result suppression.

The renderer receives sanitized facts, hashes, relative paths and locations, not
raw source. No source viewer may reuse a pathname read, accept an absolute path,
or broaden the existing 32-entry authorization cap implicitly.

## Proposed capability contract

Add one explicit capability-scoped operation only after owner and security
approval:

```ts
type SourceViewRequest = {
  workspaceId: string;
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  authorizationId: string;
  entryId: string;
  expectedSha256: string;
  line?: number;
};

type SourceViewResult =
  | {
      status: 'COMPLETED';
      projectId: string;
      snapshotId: string;
      sourceRevision: string;
      entryId: string;
      relativePath: string;
      sha256: string;
      bytes: number;
      content: string;
      highlightLine?: number;
    }
  | { status: 'BLOCKED' | 'CANCELLED' | 'STALE' | 'FAILED'; code: string };
```

The request contains opaque project, snapshot and entry identities plus the
expected content hash. The renderer never supplies a filesystem path. The main
process validates the trusted sender and delegates to a core capability that
rechecks session, project, grant, snapshot, revision, entry authorization and
revocation before and after one bounded descriptor-relative acquisition.

The result must be discarded on project switch, disconnect, revocation, newer
request generation or hash mismatch. One outstanding request per pane is
enough for Release 1. Cancellation is mandatory and the native helper must be
terminated on cancellation, deadline or authorization loss.

## Policy and UI limits

- Allow only the existing `.js`, `.jsx`, `.ts` and `.tsx` policy initially.
- Reuse the 128 KiB per-file and 512 KiB aggregate limits; a source viewer does
  not create a second unrestricted budget.
- Do not read secrets, excluded/generated files, symlinks, hard links, special
  files or files absent from the validated snapshot.
- Render text as text with escaped markup; no HTML interpretation or execution.
- Do not log, persist, upload, send to an LLM, or expose absolute paths.
- Keep line numbers and a bounded highlighted range; do not claim perfect secret
  detection. Source content itself remains a residual exposure while visible.
- Provide an explicit “source access” consent/authorization step per file or
  clearly document the owner-approved session-scoped equivalent before opening.

The Inspector action must be labeled “View authorized source” and remain
disabled with a truthful explanation when the grant, snapshot, policy or native
helper is unavailable. There must be no fake editor button in the current R3
build.

## Required tests before implementation approval

1. Contract tests reject renderer paths, mismatched project/snapshot/revision,
   expired or revoked authorizations, unauthorized entry IDs, unsupported
   extensions, oversized content, symlink/hard-link/special files and hash
   mismatches.
2. IPC tests accept only the trusted frame/origin and allowlisted operation;
   no generic `readFile`, shell, URL, or arbitrary path capability exists.
3. Core tests prove cancellation, stale-result suppression, project isolation,
   no publication after revocation and no source logging/persistence.
4. Disposable synthetic fixtures cover a normal module, a partial project,
   excluded secrets, a relationship line highlight and a replaced source file.
5. Electron tests verify the pane at 1280×800 and 1440×900, re-entry after
   project switching, collapsed Inspector behavior and read-only rendering.

Owner/security approval is required before adding the IPC method, preload
surface, renderer pane or any raw-source return contract. This specification
does not authorize implementation or multi-batch indexing.
