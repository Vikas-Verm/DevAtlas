# Phase 2.014 learning — secure filesystem access gate

Task #014 is a security gate, not an indexing task. The key distinction is between a trusted capability and a safe operating-system access primitive: a valid `READ_SOURCE` grant authorizes the project scope, but it does not make a pathname safe after a directory is replaced.

`services/core-engine/native/secure_fs_helper.c` supplies the descriptor-relative primitive. It anchors the walk at a root descriptor and uses `openat`, `fstatat`, `fstat`, `fdopendir`, `O_DIRECTORY` and `O_NOFOLLOW`. `services/core-engine/src/native-secure-fs.ts` streams bounded records to the trusted observation service. Missing helpers and unsupported platforms fail closed with `UNSUPPORTED_SAFE_TRAVERSAL`; there is no pathname fallback. Manifest reads use a bounded descriptor read and final identity checks. `O_NOFOLLOW` protects the final component only; ancestor replacement, mounts and hard-link provenance still require explicit policy and tests.

The test-only adapter marker is deliberately not a production escape hatch. It lets deterministic tests exercise authorization, cancellation, revocation, budgets and evidence publication without pretending that mocks prove OS containment. Native platform tests must separately prove the selected primitive on macOS ARM64 and Linux CI.

Exercises: (1) explain why a path prefix is not containment and why `/project-other` is not inside `/project`; (2) design a replacement-race test that keeps the original directory alive and proves the replacement has a different device/inode identity.

Questions and answers: 1) What does a capability scope? — workspace, project and operation. 2) What does `O_NOFOLLOW` not protect? — ancestor components. 3) What happens when the native adapter lacks descriptor-relative traversal? — the affected observation fails closed. 4) Why cap bytes before parsing? — to bound allocation and prevent growth races from becoming unbounded reads. 5) Why retain revocation checks after reading? — to suppress stale evidence after authorization ends.
