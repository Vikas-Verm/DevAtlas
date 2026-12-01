# DevAtlas development setup

Task #004 selects Node.js `24.15.0` and pnpm `11.25.0`. Use the existing user-level version manager; do not replace system Node or modify global shell configuration.

```sh
nvm use 24.15.0
pnpm install --frozen-lockfile
pnpm check
```

The foundation is intentionally resource-conscious for the owner-confirmed 8 GiB Apple Silicon machine. AI libraries, models, Neo4j, Qdrant, Docker services and Python AI environments are not installed.

Useful commands:

- `pnpm dev:desktop` — Vite renderer development server; Electron launch wiring remains a future packaging step.
- `pnpm build` — builds all executable workspace packages.
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` — focused checks.
- `pnpm validate:blueprint`, `pnpm validate:specs`, `pnpm test:specs` — preserved Python checks.
- `pnpm check` — combined local validation.

The authoritative contracts remain under `specs/contracts/v1/`. Generated contract schema copies under package `dist/` are disposable build output and are not edited by hand.
