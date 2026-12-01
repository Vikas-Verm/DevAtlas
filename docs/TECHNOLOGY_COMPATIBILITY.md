# Preliminary technology compatibility and licensing review

Status: preliminary planning evidence, re-audited 2026-12-01. Not an approval to install or distribute. Exact versions and licenses must be rechecked when a dependency enters an approved slice.

| Technology | Purpose | Installed | Candidate constraint | License/commercial note | Initial foundation? | Verification source/status |
|---|---|---|---|---|---|---|
| Electron | Desktop shell | UNVERIFIED | Align with Node 20 and supported macOS arm64 | Review Electron license, Chromium notices and signing obligations | Proposed later | Official Electron docs: https://www.electronjs.org/docs/latest/ UNVERIFIED for selected version |
| Vue 3 / TypeScript | Renderer and contracts | UNVERIFIED | Align TypeScript with Node toolchain | MIT ecosystem components; audit transitive licenses | No | Official Vue docs: https://vuejs.org/guide/introduction.html UNVERIFIED version |
| Quasar / Pinia / Vue Router | UI/state/routing | UNVERIFIED | Must match Vue major | Review package licenses and bundled assets | No | Official docs: https://quasar.dev/ and https://pinia.vuejs.org/ UNVERIFIED |
| Node.js / NestJS | Local engine/services | Node 20.19.0 | Evaluate Node 24 LTS; Node 20 is EOL as of 2026-03-24 | Node MIT; audit Nest dependencies | No runtime yet | Node releases: https://nodejs.org/en/about/previous-releases and EOL: https://nodejs.org/en/about/eol — VERIFIED 2026-12-01 |
| Python / FastAPI | Optional AI/analysis service | Python 3.14.4 | Verify package support for Python 3.14 before use | MIT/Apache components vary; audit lockfile | No | FastAPI docs: https://fastapi.tiangolo.com/ UNVERIFIED |
| SQLite/FTS5 | Canonical local state/search | UNVERIFIED | Embedded, no service | Public domain core; extensions require review | Proposed later | SQLite docs: https://www.sqlite.org/fts5.html UNVERIFIED |
| Neo4j Community | Derived graph | Not started | Check arm64/container profile and edition terms | Review current Community distribution and commercial terms | Optional profile | Neo4j licensing: https://neo4j.com/licensing/ UNVERIFIED |
| NumPy | Learning vector database | UNVERIFIED | Python ABI/wheel support for 3.14 | BSD-3-Clause; verify bundled components | No | NumPy license: https://numpy.org/doc/stable/license.html UNVERIFIED |
| Qdrant / pgvector | Optional retrieval profile | Not started | Service/container and storage overhead | Review Apache/PostgreSQL extension terms | No | Qdrant docs: https://qdrant.tech/documentation/ UNVERIFIED |
| Ollama / llama.cpp | Optional local models | Not started | Disk/RAM/GPU dependent | Model and distribution terms vary; never infer from runtime license | No | Official repos/docs required per model; UNVERIFIED |
| LangGraph / LangChain | Optional agent learning | UNVERIFIED | Python/Node package compatibility | Audit package and transitive licenses | No | Official docs: https://langchain-ai.github.io/langgraph/ UNVERIFIED |
| OpenTelemetry | Optional local observability | UNVERIFIED | SDK/runtime alignment | Apache-2.0 ecosystem; audit exporters | No | Official docs: https://opentelemetry.io/docs/ UNVERIFIED |
| Docker Desktop | Optional local services | 28.5.1 | Storage/resource profile | Commercial use terms depend on organization size/use; review before team rollout | No | Docker terms/docs: https://docs.docker.com/subscription/ UNVERIFIED |

## Task #004 verified selection

Node.js `24.15.0` is selected through `.node-version`; pnpm `11.25.0` is selected in `package.json`. The installed ARM64 toolchain passed TypeScript, lint, format, Vitest and workspace build checks. Electron `39.8.10`, Vue `3.5.25`, Quasar `2.36.0`, Vite `7.3.1` and Sass `1.97.3` built on the local machine. Electron embeds its own Node runtime; this does not claim packaging or GUI startup compatibility on every platform.

## Runtime recommendations

| Area | Candidate | Recommendation/status |
|---|---|---|
| Node development | 20.19.0 installed; 22 LTS and 24 LTS candidates | Prefer evaluating Node 24 LTS for long-term development if Electron/Nest/pnpm/native-module evidence supports it. Do not upgrade in Task #002. Electron embeds its own Node runtime; do not conflate the two. |
| Python | 3.14.4 installed; 3.12/3.13 conservative candidates | Prefer evaluating Python 3.12 or 3.13 for broad native-wheel compatibility; retain system Python and use isolated virtual environments later. |
| Package manager | pnpm 11.25.0 installed | Proposed single JavaScript package manager; lockfile required once workspace is scaffolded. |
| TypeScript/UI/test | Vue 3, Quasar, Pinia, Vue Router, Vite, Vitest, Playwright | Proposed; exact compatible versions unverified. |
| Contracts | Zod or equivalent | Proposed; choose after contract package design. |

Node 20 is the current installed runtime and is not selected as the long-term production foundation; official Node release data lists v20 as EOL and v24 as LTS. Electron recommends an LTS development runtime and embeds its own Node version, so the development runtime and Electron runtime must be tested separately. Official Electron guidance states that only its latest three stable major lines are supported. Python 3.14 is a current feature series, but 3.12/3.13 remain conservative candidates for broad AI/native-wheel compatibility until package matrices are executed. Sources verified 2026-12-01: https://nodejs.org/en/about/previous-releases, https://nodejs.org/en/about/eol, https://www.electronjs.org/docs/latest/tutorial/electron-timelines, https://www.electronjs.org/docs/latest/tutorial/tutorial-prerequisites, https://www.python.org/downloads/.

Decision rule: no dependency becomes mandatory solely because it is popular. The foundation slice uses Python standard library and existing Git/Node/Python executables only. Any later package requires a pinned version, license evidence, supported-platform check, security review and a measured reason to add it.
