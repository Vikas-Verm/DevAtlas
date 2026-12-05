# Phase 2.017-R1 — Secure source acquisition and symbols

## Core concepts

R1 separates ordinary project connection from source analysis. `SourceAnalysisService.authorize` first validates the existing scoped grant, performs a trusted structure discovery, and issues a short-lived opaque authorization containing only eligible entry IDs and the structure observation ID. Renderer paths are never accepted. `analyze` rechecks authorization before each read and after the batch; revocation or cancellation clears pending evidence.

`services/core-engine/native/secure_fs_helper.c` uses a dedicated `--source` mode. It opens the trusted root and each relative directory component with descriptor-relative `openat`, `O_DIRECTORY` and `O_NOFOLLOW`, validates opened device/inode identity, rejects symlinks, special files and hard links, and reads only allowlisted `.js`, `.jsx`, `.ts` and `.tsx` files. `services/core-engine/src/native-secure-fs.ts` bounds the protocol output and hashes the exact acquired bytes with SHA-256. `SourceAnalysisService` binds the parser result to the project and structure snapshot.

Built core-engine artifacts run parsing through `parser-worker.js`, with a deadline and termination path. Source acquisition remains in the trusted core boundary; raw source is not returned to the renderer or stored. The parser remains syntax-only: it does not execute code, resolve modules, evaluate configs or claim semantic/runtime evidence.

## Limits

Per source: 128 KiB. Aggregate: 512 KiB. Maximum files: 32. AST nodes: 10,000. Diagnostics: 32. Parser deadline: 2 seconds. Concurrency: 1. Native protocol output is bounded to 256 KiB for the base64-encoded single-file record. Existing discovery limits remain unchanged.

## Exercise

Create a disposable project with `src/server.ts`, a symlink to an outside `.ts` file and a hard link to a regular source file. Connect it, discover Structure, authorize symbol analysis, and explain why only the regular single-link source entry can be acquired. Then modify the source and explain why a new structure authorization is required before analyzing again.

## Interview questions

1. Why is an opaque entry ID safer than allowing the renderer to send a relative or absolute path?
2. Which race conditions remain even after descriptor-relative `openat` and `O_NOFOLLOW` checks?
3. Why should parser cancellation terminate a worker instead of merely ignoring its eventual result?

## References

- `services/core-engine/src/source-analysis.ts`
- `services/core-engine/src/native-secure-fs.ts`
- `services/core-engine/native/secure_fs_helper.c`
- `services/core-engine/src/parser-worker.js`
- `services/core-engine/tests/source-analysis.test.ts`
- `services/core-engine/tests/native-secure-fs.test.ts`

## R2 correction: safe partial analysis

`services/core-engine/src/source-analysis.ts` now distinguishes an individually rejected source
entry from a batch-integrity failure. The native helper still rejects hard links before reading
them; the service records only the sanitized relative path and rejection code, continues with
independently authorized entries, and returns `PARTIAL`. Root identity changes, revoked grants,
cancellation, malformed protocol and helper failures remain fail-closed and discard files.

The renderer now separates Structure and Symbols into mutually exclusive tabs. Symbol selection
shows symbol metadata in the existing Inspector, while the Symbols tab provides actual kind
counts, filters, clear-filter behavior and rejected-entry visibility without exposing source
bytes or absolute paths.

Exercise: create one normal `.ts` file and one hard link to a `.ts` file in a disposable project.
Analyze both and verify the normal file's symbols remain while the hard-link file is listed as
rejected and its function name never appears in serialized results.
