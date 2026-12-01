# Contract implementation guide

`specs/contracts/v1/` is authoritative. `packages/contracts` compiles every schema with AJV’s Draft 2020-12 implementation, registers the `x-invalidExamples` annotation as a non-validation metadata keyword, enables strict mode and `allowUnionTypes`, and adds `ajv-formats` for declared formats. Remote schema loading is not configured.

The package exposes `listSupportedContracts`, `getContractSchema`, `validateContract`, `parseContract` and `createErrorEnvelope`. Validation errors contain keyword, instance path, schema path and safe messages; payload values are not serialized into ordinary errors.

Build copies schemas to `packages/contracts/dist/schemas` using `scripts/sync_contract_schemas.mjs`. Source schemas are never manually duplicated. TypeScript boundary types are intentionally generic in this first slice; runtime validation is the source of truth, while typed application adapters are a later step. CI and package tests verify all 20 schemas, valid examples, invalid examples and strict privileged request behavior.
