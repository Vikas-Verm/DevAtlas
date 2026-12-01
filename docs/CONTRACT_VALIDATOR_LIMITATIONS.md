# Contract validator limitations

The Phase 0.3 validator is intentionally a Python-standard-library checker, not a complete JSON Schema Draft 2020-12 implementation.

Supported/enforced subset: root object type, closed-object additional properties, required fields, const, enum, scalar type checks, string length, numeric minimum/maximum, contract-file inventory, valid/invalid examples, SQL specification checks, job/evidence reference transitions and the existing independent blueprint validator.

Not enforced: regular-expression pattern semantics, date-time format semantics, nested `items` constraints, `$ref` resolution, oneOf/allOf/anyOf, conditional schemas, minItems/maxItems and complete nested object/array validation. These keywords are reported in validator output as unsupported or not enforced; they are not silently presented as fully validated.

No references are currently resolved because schemas are self-contained. A standards-compliant Draft 2020-12 validator is required before production TypeScript contracts are used. Task #004 should evaluate a TypeScript validator for the desktop/core foundation and separately evaluate Python-side standards-compliant validation when the AI service is implemented. No paid tooling is required.
