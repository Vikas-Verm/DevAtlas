# Task #007 learning notes — workspace selection and grants

The renderer is untrusted UI. In `apps/desktop/src/preload/preload.ts` it receives three named methods, while `apps/desktop/src/main/main.ts` owns the native dialog and session manager. `workspace.selectFolder` accepts display metadata only; the path comes from Electron's `dialog.showOpenDialog` result.

`services/core-engine/src/workspace.ts` demonstrates canonicalization, component-safe duplicate identity, opaque grant IDs, session binding, workspace/project scope and revocation-at-use. `realpath` handles the selected root's current symlink target, but a later file-open operation still needs a second realpath/containment check to address symlink and TOCTOU races.

The desktop UI shows actual registered session state and a read-only indicator. It does not scan, write, execute commands, call AI or contact a network service. Closing the window revokes the in-memory session grants; there is no persistence yet.

## Exercises

1. Add a test proving a second `WorkspaceSessionManager` cannot authorize the first manager's grant, then explain why an opaque ID alone is insufficient without session binding.
2. Design the file-open boundary for Task #009: canonicalize the requested path immediately before opening, compare it component-wise to the active grant root, and reject symlink replacement or scope changes.

## Assessment questions and answers

1. **Why must the renderer not authorize a path?** Because it is an untrusted process; the trusted main process must obtain and validate the native selection.
2. **What does `realpath` provide?** A canonical current filesystem identity used for duplicate detection and root binding; it is not complete TOCTOU protection.
3. **Why are grant IDs opaque?** They avoid exposing path authority and make capabilities explicit handles rather than guessable resource names.
4. **When is revocation checked?** At use/authorization time and during session cleanup, not only when the grant is created.
5. **What is deliberately absent from Task #007?** Persistence, file scanning, writes, command execution, managed engine processes and the centralized module registry.
