# Task #004 dependency inventory

Versions below are the resolved versions in `pnpm-lock.yaml` after installation on Node.js 24.15.0. Licenses are package metadata/licensing expectations and still require commercial distribution review.

| Dependency | Resolved | Consumer | Type | Purpose/license note |
|---|---:|---|---|---|
| `ajv` | 8.20.0 | contracts | runtime | Draft 2020-12 validator; MIT |
| `ajv-formats` | 3.0.1 | contracts | runtime | standard formats; MIT |
| `vue` | 3.5.46 | desktop | runtime | renderer; MIT |
| `quasar` | 2.36.0 | desktop | runtime | UI foundation; MIT |
| `electron` | 42.11.16 | desktop | development/runtime shell | desktop runtime; MIT/Chromium notices require packaging review |
| `vite` | 7.3.8 | desktop | development | renderer build; MIT |
| `@vitejs/plugin-vue` | 6.0.11 | desktop | development | Vue transform; MIT |
| `sass` | 1.108.2 | desktop | development | Quasar stylesheet compilation; MIT |
| `typescript` | 5.9.3 | workspace | development | compiler; Apache-2.0 |
| `vitest` | 4.1.12 | workspace | development | unit tests; MIT |
| `eslint` | 9.39.5 | workspace | development | linting; MIT |
| `typescript-eslint` | 8.74.0 | workspace | development | TypeScript lint config; MIT |
| `prettier` | 3.10.1 | workspace | development | formatting; MIT |
| `@types/node` | 24.19.4 | workspace | development | Node types; MIT |

The lockfile contains transitive dependencies. `pnpm install` initially blocked lifecycle scripts; the final workspace policy explicitly allows only Electron and esbuild, while `@parcel/watcher` remains blocked. No audit command was run against credentials or external services. No known runtime vulnerability was independently assessed in this increment; run the organization’s approved audit process before release. Native/embedded Electron, Sass and ARM64 packaging require continued review. No paid dependency or service was introduced.
