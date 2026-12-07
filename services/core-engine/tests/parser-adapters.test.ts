import { describe, expect, it } from 'vitest';
import {
  connectedSourceParsingGate,
  DEFAULT_PARSER_LIMITS,
  ParserCapabilityRegistry,
  type InMemorySourceInput,
} from '../src/index.js';

function source(overrides: Partial<InMemorySourceInput> = {}): InMemorySourceInput {
  return {
    sourceKind: 'IN_MEMORY_SYNTHETIC',
    projectId: 'project-synthetic',
    relativePath: 'src/example.ts',
    snapshotId: 'snapshot-1',
    language: 'TypeScript',
    content:
      'class Service { method(value: string) { return value; } }\nfunction named() {}\nconst arrow = () => 1;\n',
    ...overrides,
  };
}

describe('syntax-only parser adapters', () => {
  it('extracts classes, methods, named functions and anonymous functions with locations', () => {
    const result = new ParserCapabilityRegistry().parse(source());
    expect(result.status).toBe('COMPLETED');
    expect(result.symbols.map((symbol) => [symbol.kind, symbol.name])).toEqual([
      ['CLASS', 'Service'],
      ['METHOD', 'method'],
      ['FUNCTION', 'named'],
      ['FUNCTION', '<anonymous>'],
    ]);
    expect(result.symbols[0]?.span.startLine).toBe(1);
    expect(result.symbols[1]?.span.startLine).toBe(1);
    expect(result.symbols[2]?.span.startLine).toBe(2);
    expect(result.symbols.every((symbol) => symbol.projectId === 'project-synthetic')).toBe(true);
    expect(result.symbols[0]?.syntaxFacts).toMatchObject({
      classMemberCount: 1,
    });
    expect(result.symbols[1]?.syntaxFacts).toMatchObject({
      parameterNames: ['value'],
      parameterCount: 1,
      emptyBody: false,
      returnCategories: ['identifier'],
      enclosingClass: 'Service',
    });
    expect(JSON.stringify(result)).not.toContain('return value');
  });

  it('supports JavaScript, CRLF and unicode without changing deterministic ordering', () => {
    const registry = new ParserCapabilityRegistry();
    const input = source({
      language: 'JavaScript',
      relativePath: 'src/éxample.js',
      content: 'function café() {}\r\nconst value = () => café();\r\n',
    });
    const first = registry.parse(input);
    const second = registry.parse(input);
    expect(first).toEqual(second);
    expect(first.symbols.map((symbol) => symbol.name)).toEqual(['café', '<anonymous>']);
    expect(first.symbols[1]?.span.startLine).toBe(2);
  });

  it('reports malformed syntax and empty files without fabricating symbols', () => {
    const registry = new ParserCapabilityRegistry();
    const malformed = registry.parse(source({ content: 'function broken( {' }));
    const empty = registry.parse(source({ content: '' }));
    expect(malformed.symbols).toEqual([]);
    expect(malformed.diagnostics.length).toBeGreaterThan(0);
    expect(empty.status).toBe('COMPLETED');
    expect(empty.symbols).toEqual([]);
  });

  it('returns explicit unsupported and blocked states', () => {
    const registry = new ParserCapabilityRegistry();
    expect(registry.list()).toEqual(['JavaScript', 'TypeScript']);
    const unsupported = registry.parse(source({ language: 'Ruby' }));
    expect(unsupported.language).toBe('UNKNOWN');
    expect(unsupported.diagnostics).toContain('UNSUPPORTED_LANGUAGE');
    expect(connectedSourceParsingGate()).toEqual({
      status: 'BLOCKED',
      code: 'UNSUPPORTED_SAFE_SOURCE_ACQUISITION',
      reason: expect.stringContaining('approved manifests'),
    });
  });

  it('enforces source, AST, deadline and cancellation limits', () => {
    const registry = new ParserCapabilityRegistry();
    const oversized = registry.parse(
      source({ content: 'x'.repeat(DEFAULT_PARSER_LIMITS.maxSourceBytes + 1) }),
    );
    expect(oversized.status).toBe('PARTIAL');
    expect(oversized.diagnostics).toContain('SOURCE_SIZE_LIMIT');
    const limited = registry.parse(source(), { maxAstNodes: 1 });
    expect(limited.status).toBe('PARTIAL');
    expect(limited.diagnostics).toContain('PARSER_LIMIT');
    const controller = new AbortController();
    controller.abort();
    const cancelled = registry.parse(source(), undefined, controller.signal);
    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.diagnostics).toContain('CANCELLED');
  });

  it('detects bounded data and execution boundaries only with supporting context', () => {
    const result = new ParserCapabilityRegistry().parse(
      source({
        relativePath: 'src/data.ts',
        content: [
          "import mongoose from 'mongoose';",
          "import axios from 'axios';",
          "import jwt from 'jsonwebtoken';",
          'const UserSchema = new mongoose.Schema({});',
          "const User = mongoose.model('User', UserSchema);",
          'async function refresh() { await User.findOne({}); }',
          'User.updateOne({});',
          "axios.get('/health');",
          'setTimeout(() => User.deleteMany({}), 10);',
          "events.on('ready', onReady);",
          'jwt.verify(token, secret);',
        ].join('\n'),
      }),
    );
    expect(result.boundaries.map((fact) => fact.kind)).toEqual(
      expect.arrayContaining([
        'DATABASE_LIBRARY',
        'DATABASE_MODEL',
        'DATABASE_SCHEMA',
        'ASYNC_FUNCTION',
        'AWAIT_EXPRESSION',
        'DATABASE_OPERATION',
        'EXTERNAL_INTEGRATION',
        'JOB',
        'EVENT_REGISTRATION',
      ]),
    );
    expect(
      result.boundaries.find(
        (fact) => fact.kind === 'DATABASE_OPERATION' && fact.operation === 'findOne',
      ),
    ).toMatchObject({ classification: 'READ', name: 'User' });
    expect(
      result.boundaries.find(
        (fact) => fact.kind === 'DATABASE_OPERATION' && fact.operation === 'updateOne',
      ),
    ).toMatchObject({ classification: 'UPDATE', name: 'User' });
    expect(JSON.stringify(result)).not.toContain('/health');
    expect(
      result.boundaries.some(
        (fact) => fact.kind === 'AUTHENTICATION' && fact.name === 'jwt.verify',
      ),
    ).toBe(true);
  });

  it('detects sanitized configuration references and bounded rule candidates conservatively', () => {
    const result = new ParserCapabilityRegistry().parse(
      source({
        relativePath: 'src/rules.ts',
        content: [
          'const config = { port: process.env.PORT, node: process.env["NODE_ENV"] };',
          'const dynamic = process.env[envName];',
          'function checkCreditLimit(order) {',
          '  if (order.total > order.creditLimit) throw new Error("SENSITIVE_SENTINEL");',
          '  if (!order.customerId) return false;',
          '  return validator.validate(order);',
          '}',
          'function shadowed(process) { return process.env.SHADOWED; }',
        ].join('\n'),
      }),
    );
    expect(result.configuration.map((fact) => [fact.kind, fact.name])).toEqual([
      ['CONFIG_DECLARATION', 'config'],
      ['ENVIRONMENT_REFERENCE', 'PORT'],
      ['ENVIRONMENT_REFERENCE', 'NODE_ENV'],
    ]);
    expect(result.configuration.map((fact) => fact.accessPattern)).toEqual([
      undefined,
      'DOT',
      'LITERAL_BRACKET',
    ]);
    expect(result.unsupportedPatterns).toEqual(
      expect.arrayContaining(['DYNAMIC_ENVIRONMENT_KEY', 'SHADOWED_PROCESS_IDENTIFIER']),
    );
    expect(result.businessRules.map((fact) => fact.kind)).toEqual(
      expect.arrayContaining(['CONDITIONAL_EXCEPTION', 'EARLY_RETURN', 'VALIDATION_LIBRARY']),
    );
    expect(JSON.stringify(result)).not.toContain('SENSITIVE_SENTINEL');
  });
});
