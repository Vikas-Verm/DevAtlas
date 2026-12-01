# Phase 0.1 environment audit

Audit date: 2026-12-01 (Asia/Kolkata). This is the Task #002 re-audit. Read-only commands were run from the DevAtlas root. No personal files, secrets, keychains, SSH keys, employer repositories or unrelated directories were inspected.

| Area | Observation | Impact |
|---|---|---|
| OS | macOS 26.6.2, build 25G83 | macOS-first proposal is plausible; cross-platform remains untested |
| Architecture | arm64 | Native dependency and desktop packaging checks are required later |
| CPU/RAM | `sysctl -n hw.memsize` and `hw.ncpu` were denied by sandbox policy | Resource capacity is unknown; do not claim model feasibility |
| Disk | Previous: 16 GiB available, 91%. Current: 15 GiB available, 92% at final audit | The claimed 25 GB cleanup is not observable as an increase in this comparable filesystem measurement; large models/containers remain constrained |
| Git | 2.48.1; project is not a Git repository | No commit baseline, diff or remote inspection available |
| Node/npm | Node v20.19.0; npm 10.8.2 | Candidate foundation runtime; exact package compatibility pending |
| pnpm | 11.25.0 | Available, but no package manifest selects it |
| Python/pip | Python 3.14.4; pip 26.1 | Standard-library validation works; native AI packages may lag this version |
| Docker | Docker 28.5.1; Compose v2.40.3-desktop.1 | Available but intentionally not started |
| Java | Not installed | Neo4j/Qdrant profiles must not assume Java; verify distribution-specific needs later |
| Manifests/tests | No package, Python, Docker or test configuration found | No application or dependency checks were available |

Feasibility: lightweight deterministic development is feasible with current Node/Python/Git tooling and no AI service. Neo4j, Qdrant and local LLM profiles are possible in principle but blocked from a responsible capacity claim by restricted RAM/CPU observations, low disk headroom and no benchmark. No software was installed, no container/model was started and no remote service was contacted.

## Task #004 owner-confirmed and measured observations

The owner confirmed a MacBook Air, Apple Silicon ARM64, 8 GiB unified memory and 8 logical CPU cores. Owner terminal evidence reported `/dev/disk3s5`, 228 GiB total, 142 GiB used and 36 GiB available at `/System/Volumes/Data`. The owner also separately reported System Settings totals of 245.11 GB total, 203.32 GB used and 41.79 GB calculated remaining. These accounting methods are not equivalent. A current `df -h /System/Volumes/Data` before dependency installation showed 38 GiB available; after installing the foundation workspace it was rechecked and must be recorded in the Task #004 report. No cleanup or unrelated deletion was performed.

Task #004 verified Node 24.15.0 is installed alongside older user-level Node versions, pnpm 11.25.0 is available, and the workspace uses the selected Node/pnpm pair. The foundation deliberately does not install AI libraries, models, Neo4j, Qdrant, Java, Docker services or Python AI environments.
