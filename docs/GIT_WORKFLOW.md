# DevAtlas Git workflow

Status: accepted development workflow for the DevAtlas repository. This governs development of DevAtlas itself; it does not grant the finished application permission to modify monitored repositories.

## Branches

- `master`: stable production/release branch; no routine direct development.
- `stage`: integration and release-candidate verification.
- `dev`: primary integration branch.
- Feature branches originate from `dev` and use `feature/DEVATLAS-XXX-short-description`.
- Other prefixes: `fix/`, `hotfix/`, `docs/`, `refactor/`, `experiment/`, `release/`.

Normal promotion is `feature → dev → stage → master`. The owner/architect reviews before each merge or promotion. No automatic merge or promotion is performed by Codex.

## Working procedure

Synchronize `dev` with fast-forward-only updates, create a task branch, implement only approved scope, run checks, update status/docs, inspect the diff, commit with a Conventional Commit message and task ID, push the branch, and prepare PR details. Merge only after review. Run broader integration checks on `dev`, release-candidate/security/package checks on `stage`, and approved release verification on `master`.

Hotfixes branch from `master`, are validated and approved before merging, then reconciled into `stage` and `dev`. Failed tests block promotion. Rejected PRs remain available for revision or are closed without rewriting shared history. Roll back by reverting the approved commit or promoting the last known-good revision; do not force-push.

## History policy

Use merge commits for promotion branches so ancestry remains visible. Rebasing is allowed only on an unshared feature branch. Avoid independently squash-merging identical changes at each promotion because it obscures ancestry; squash may be used for a small feature branch only when the owner explicitly prefers it and the PR retains task traceability.

Commit examples: `docs(DEVATLAS-002): define high-level architecture`, `test(DEVATLAS-005): cover synthetic API failure`.

The stable feature IDs such as `1.01` and `45.32` are product requirements and must never be renamed to match task IDs. GitHub Actions is planned but not configured in this task.
