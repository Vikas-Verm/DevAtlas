# ADR-0045 — Bounded observation security checks

Status: Accepted for Task #014 implementation; native helper is the selected macOS/Linux adapter, subject to owner review and CI evidence.

## Decision

Keep project observations in the trusted core-engine boundary and require an active, project-scoped `READ_SOURCE` grant before every directory step and before completing a result. Use component-aware path containment, skip symbolic links and special files, validate the registered root identity before and after traversal, validate supported manifest identity immediately before reading, and enforce deadline, entry, cancellation and per-service concurrency limits.

## Rationale

The observation slice needs real read-only evidence while remaining resource-aware on the owner’s 8 GiB machine. A string-prefix check, one initial authorization, or one initial `realpath` is insufficient. The implementation therefore fails closed when the grant, root identity or manifest identity cannot be established.

## Consequences and limits

Task #014 selects a small standalone C helper (`services/core-engine/native/secure_fs_helper.c`) rather than a Node-API addon. The helper is compiled with the host C compiler and invoked only by the trusted core-engine process. It anchors the walk at a root descriptor, resolves components with `openat(..., O_DIRECTORY | O_NOFOLLOW)`, checks entries with `fstatat(..., AT_SYMLINK_NOFOLLOW)`, validates opened identities with `fstat`, enumerates held directory descriptors with `fdopendir`, rejects cross-device mounts, symlinks and special files, and reads supported manifests through bounded descriptor reads. The Node adapter streams records, rechecks authorization before publication, kills the helper on cancellation/revocation/deadline, and rejects a missing helper.

The helper requires a POSIX C compiler (`cc`, Xcode Command Line Tools/clang on macOS, GCC or clang on Linux) and produces an ignored local binary. It has no third-party runtime dependency and avoids Electron/Node ABI coupling; packaged applications must ship a platform-built helper and must not use a development-tree binary. Unsupported platforms remain fail-closed. Complete OS sandboxing and universal TOCTOU elimination are not claimed: root path replacement is detected by identity checks, while mount/hard-link policies are conservative and ancestor protections depend on the OS descriptor primitives. Production SQLite and AST/indexing remain future work.

## Task #017-R1 source-analysis extension

The owner-authorized R1 increment adds a separate, session-scoped source-analysis authorization. It is not implied by folder connection or an ordinary `READ_SOURCE` grant. The trusted core selects eligible entry IDs from a validated structure snapshot; renderer-supplied paths are rejected. The native helper has a dedicated source mode that accepts only relative `.js`, `.jsx`, `.ts` and `.tsx` entries, opens each intermediate component with `openat(..., O_DIRECTORY | O_NOFOLLOW)`, validates device and opened object identity, rejects symlinks, special files and hard links, and reads at most 128 KiB from the opened descriptor. The wrapper bounds protocol output and hashes the exact bytes with SHA-256 before syntax-only parsing.

Source analysis is authorized only for synthetic disposable projects on supported macOS and Linux hosts. Authorization, snapshot identity and grant state are checked before, during and after acquisition; cancellation/revocation suppresses publication. A bounded worker is used by built core-engine artifacts and is terminated on cancellation or deadline. This does not eliminate ancestor rename races, mount or hard-link risks beyond the documented checks, OS sandboxing, or universal TOCTOU risk. Unsupported helper/platform states fail closed. No raw source is returned to the renderer or persisted, and semantic analysis remains outside the scope.
