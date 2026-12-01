# Start with Codex

Extract this folder into a new empty repository (or copy its contents into the root). Keep AGENTS.md at repository root. Open that folder in Codex and paste the prompt below. Use a new repository and synthetic projects; do not give it your employer's source.

> Read AGENTS.md and all referenced blueprint documents. This is DevAtlas AI, a local-first engineering intelligence platform, not an AI code-writing product. I am building it to learn AI engineering. Preserve all 45 modules and stable feature IDs in FEATURE_REGISTER.csv. Do not try to implement all of them now. Start Phase 0.1: inspect the repository, reconcile V1.1, summarize the architecture, identify open decisions and compatibility risks, propose a minimal monorepo scaffold and the first vertical slice with tests. Explain the concepts to me as an instructor. Then implement only the approved documentation and validation foundation, with synthetic fixtures planned but not implemented, no paid APIs, no cloud dependency and no employer project access. Maintain PROJECT_STATUS.md and the feature register; report actual test results and blockers. Do not mark anything verified without evidence. Keep AGENTS.md and the blueprint intact unless I approve a scope change.

## Resume prompt
> Read AGENTS.md, PROJECT_STATUS.md, FEATURE_REGISTER.csv and relevant design docs. Inspect actual changes and existing test evidence. Continue the next unfinished approved slice without recreating completed work. Explain what I will learn, implement and test a small increment, update status and feature IDs accurately, and report unresolved blockers.

## Review prompt
> Independently review the current increment against its feature IDs, acceptance tests, security boundaries and no-LLM requirements. Run available checks; identify confirmed failures separately from suspected risks. Do not expand scope or mark untested behavior verified. Explain findings and learning points.
