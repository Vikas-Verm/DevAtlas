import Ajv2020Module from 'ajv/dist/2020.js';
import addFormatsModule from 'ajv-formats';
import type { ErrorObject, ValidateFunction } from 'ajv';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type ContractName =
  | 'request-envelope'
  | 'response-envelope'
  | 'error-envelope'
  | 'workspace-descriptor'
  | 'project-descriptor'
  | 'repository-descriptor'
  | 'folder-grant'
  | 'source-location'
  | 'revision-reference'
  | 'source-snapshot'
  | 'evidence-record'
  | 'job-request'
  | 'job-status'
  | 'job-event'
  | 'cancellation-request'
  | 'service-health'
  | 'projection-status'
  | 'permission-decision'
  | 'audit-event'
  | 'redaction-metadata';

export interface ValidationIssue {
  keyword: string;
  instancePath: string;
  schemaPath: string;
  message: string;
}

export interface ContractValidationResult<T = unknown> {
  valid: boolean;
  value?: T;
  issues: ValidationIssue[];
}

type JsonSchema = Record<string, unknown> & { $id?: string };
type AjvInstance = {
  compile: (schema: object) => ValidateFunction;
  addKeyword: (keyword: object) => void;
};
const Ajv2020 = Ajv2020Module as unknown as new (options?: object) => AjvInstance;
const addFormats = addFormatsModule as unknown as (ajv: AjvInstance) => void;

const localSchemaRoot = resolve(dirname(fileURLToPath(import.meta.url)), 'schemas');
const authoritativeSchemaRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../specs/contracts/v1',
);
const schemaRoot = existsSync(localSchemaRoot) ? localSchemaRoot : authoritativeSchemaRoot;
const schemaFiles = readdirSync(schemaRoot)
  .filter((file) => file.endsWith('.schema.json'))
  .sort();
const schemas = new Map<ContractName, JsonSchema>();
const validators = new Map<ContractName, ValidateFunction>();
const ajv = new Ajv2020({
  allErrors: true,
  strict: true,
  allowUnionTypes: true,
  loadSchema: undefined,
});
addFormats(ajv);
ajv.addKeyword({ keyword: 'x-invalidExamples', schemaType: 'array' });

for (const file of schemaFiles) {
  const name = file.replace('.schema.json', '') as ContractName;
  const schema = JSON.parse(readFileSync(resolve(schemaRoot, file), 'utf8')) as JsonSchema;
  schemas.set(name, schema);
  validators.set(name, ajv.compile(schema));
}

function issues(errors: ErrorObject[] | null | undefined): ValidationIssue[] {
  return (errors ?? []).map((error) => ({
    keyword: error.keyword,
    instancePath: error.instancePath,
    schemaPath: error.schemaPath,
    message: error.message ?? 'validation error',
  }));
}

export function listSupportedContracts(): ContractName[] {
  return [...schemas.keys()];
}

export function getContractSchema(name: ContractName): JsonSchema {
  const schema = schemas.get(name);
  if (!schema) throw new Error(`Unsupported contract: ${name}`);
  return structuredClone(schema);
}

export function validateContract<T = unknown>(
  name: ContractName,
  value: unknown,
): ContractValidationResult<T> {
  const validator = validators.get(name);
  if (!validator)
    return {
      valid: false,
      issues: [
        {
          keyword: 'contract',
          instancePath: '',
          schemaPath: '',
          message: `Unsupported contract: ${name}`,
        },
      ],
    };
  const valid = validator(value);
  return valid
    ? { valid: true, value: value as T, issues: [] }
    : { valid: false, issues: issues(validator.errors) };
}

export function parseContract<T = unknown>(name: ContractName, value: unknown): T {
  const result = validateContract<T>(name, value);
  if (!result.valid) {
    const detail = result.issues
      .map((issue) => `${issue.instancePath || '/'} ${issue.message}`)
      .join('; ');
    throw new Error(`VALIDATION_ERROR: ${detail}`);
  }
  return result.value as T;
}

export interface ErrorEnvelopeInput {
  schemaVersion: string;
  errorCode: string;
  message: string;
  correlationId: string;
  retryable: boolean;
  component: string;
  issues?: Array<{ path: string; code: string; message: string }>;
}

export function createErrorEnvelope(input: ErrorEnvelopeInput): ErrorEnvelopeInput {
  const result = validateContract('error-envelope', input);
  if (!result.valid) throw new Error('VALIDATION_ERROR: invalid error envelope');
  return input;
}
