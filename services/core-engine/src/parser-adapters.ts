import * as ts from 'typescript';

export const PARSER_SCHEMA_VERSION = '1.0' as const;
export const PARSER_VERSION = 'typescript-5.9-syntax-1' as const;

export type ParserLanguage = 'JavaScript' | 'TypeScript';
export type ParserStatus = 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED' | 'BLOCKED';
export type SymbolKind = 'FUNCTION' | 'CLASS' | 'METHOD';

export interface ParserLimits {
  maxSourceBytes: number;
  maxAggregateSourceBytes: number;
  maxFiles: number;
  maxAstNodes: number;
  maxDiagnostics: number;
  deadlineMs: number;
  maxConcurrent: number;
}

export const DEFAULT_PARSER_LIMITS: ParserLimits = {
  maxSourceBytes: 128 * 1024,
  maxAggregateSourceBytes: 512 * 1024,
  maxFiles: 32,
  maxAstNodes: 10_000,
  maxDiagnostics: 32,
  deadlineMs: 2_000,
  maxConcurrent: 1,
};

export interface SourceAnalysisAuthorization {
  sourceKind: 'IN_MEMORY_SYNTHETIC';
  projectId: string;
  relativePath: string;
  snapshotId: string;
}

export interface InMemorySourceInput extends SourceAnalysisAuthorization {
  language: string;
  content: string;
}

export interface SourceSpan {
  startOffset: number;
  endOffset: number;
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
}

export interface SyntaxFacts {
  parameterNames?: string[];
  parameterCount?: number;
  explicitModifiers?: string[];
  hasBody?: boolean;
  emptyBody?: boolean;
  returnCategories?: string[];
  enclosingClass?: string;
  classMemberCount?: number;
}

export type DependencySyntaxKind = 'IMPORT' | 'EXPORT' | 'COMMONJS_REQUIRE' | 'CALL_SITE';

export interface DependencySyntaxEvidence {
  kind: DependencySyntaxKind;
  target: string;
  importedNames?: string[];
  span: SourceSpan;
  detectionReason: string;
}

export type ApplicationSyntaxKind =
  | 'APPLICATION'
  | 'ROUTER'
  | 'ROUTE'
  | 'MOUNT'
  | 'MIDDLEWARE'
  | 'CONTROLLER'
  | 'SERVICE'
  | 'FRONTEND_COMPONENT';

export interface ApplicationSyntaxEvidence {
  kind: ApplicationSyntaxKind;
  name?: string;
  container?: string;
  method?: string;
  routePath?: string;
  mountPath?: string;
  target?: string;
  handler?: string;
  order?: number;
  span: SourceSpan;
  detectionReason: string;
  observation: 'OBSERVED' | 'INFERRED';
  limitations: string[];
}

export type BoundarySyntaxKind =
  | 'DATABASE_LIBRARY'
  | 'DATABASE_SCHEMA'
  | 'DATABASE_MODEL'
  | 'DATABASE_RELATIONSHIP'
  | 'DATABASE_OPERATION'
  | 'AUTHENTICATION'
  | 'AUTHORIZATION'
  | 'JOB'
  | 'ASYNC_FUNCTION'
  | 'AWAIT_EXPRESSION'
  | 'AUTHENTICATION_LIBRARY'
  | 'EXTERNAL_INTEGRATION_LIBRARY'
  | 'EVENT_REGISTRATION'
  | 'EVENT_EMISSION'
  | 'EVENT_HANDLER'
  | 'EXTERNAL_INTEGRATION';

export interface BoundarySyntaxEvidence {
  kind: BoundarySyntaxKind;
  name?: string;
  target?: string;
  operation?: string;
  schemaName?: string;
  fieldPath?: string;
  sourceModel?: string;
  resolutionStatus?: 'RESOLVED' | 'UNRESOLVED';
  classification?:
    'READ' | 'CREATE' | 'UPDATE' | 'DELETE' | 'AGGREGATION' | 'OBSERVED' | 'INFERRED';
  scope?: 'APPLICATION' | 'ROUTE' | 'MODEL' | 'MODULE' | 'UNKNOWN';
  enclosingFunction?: string;
  span: SourceSpan;
  detectionReason: string;
  observation: 'OBSERVED' | 'INFERRED';
  limitations: string[];
}

export type ConfigurationSyntaxKind = 'ENVIRONMENT_REFERENCE' | 'CONFIG_DECLARATION';

export interface ConfigurationSyntaxEvidence {
  kind: ConfigurationSyntaxKind;
  name: string;
  accessPattern?: 'DOT' | 'LITERAL_BRACKET';
  sourceSpan: SourceSpan;
  detectionReason: string;
  observation: 'OBSERVED' | 'INFERRED';
  limitations: string[];
}

export type BusinessRuleSyntaxKind =
  | 'CONDITIONAL_COMPARISON'
  | 'VALIDATION_CHECK'
  | 'GUARD_CLAUSE'
  | 'CONDITIONAL_EXCEPTION'
  | 'EARLY_RETURN'
  | 'VALIDATION_LIBRARY';

export interface BusinessRuleSyntaxEvidence {
  kind: BusinessRuleSyntaxKind;
  conditionCategory: 'COMPARISON' | 'VALIDATION' | 'GUARD' | 'EXCEPTION' | 'EARLY_RETURN';
  enclosingFunction?: string;
  sourceSpan: SourceSpan;
  detectionReason: string;
  explanation: string;
  classification: 'OBSERVED' | 'INFERRED';
  limitations: string[];
}

export interface SymbolEvidence {
  projectId: string;
  relativePath: string;
  symbolId: string;
  name: string;
  kind: SymbolKind;
  parserVersion: string;
  snapshotId: string;
  span: SourceSpan;
  syntaxFacts?: SyntaxFacts;
  status: 'OBSERVED';
  diagnostics: string[];
  limitations: string[];
}

export interface ParserResult {
  schemaVersion: typeof PARSER_SCHEMA_VERSION;
  projectId: string;
  relativePath: string;
  snapshotId: string;
  language: ParserLanguage | 'UNKNOWN';
  status: ParserStatus;
  symbols: SymbolEvidence[];
  dependencies: DependencySyntaxEvidence[];
  application: ApplicationSyntaxEvidence[];
  boundaries: BoundarySyntaxEvidence[];
  configuration: ConfigurationSyntaxEvidence[];
  businessRules: BusinessRuleSyntaxEvidence[];
  unsupportedPatterns: string[];
  diagnostics: string[];
  limitations: string[];
  limits: ParserLimits;
}

export interface BlockedConnectedSourceResult {
  status: 'BLOCKED';
  code: 'UNSUPPORTED_SAFE_SOURCE_ACQUISITION';
  reason: string;
}

export interface ParserAdapter {
  readonly id: string;
  readonly language: ParserLanguage;
  parse(
    input: InMemorySourceInput,
    limits?: Partial<ParserLimits>,
    signal?: AbortSignal,
  ): ParserResult;
}

function effectiveLimits(overrides?: Partial<ParserLimits>): ParserLimits {
  const limits = { ...DEFAULT_PARSER_LIMITS, ...overrides };
  if (
    !Number.isInteger(limits.maxSourceBytes) ||
    limits.maxSourceBytes <= 0 ||
    !Number.isInteger(limits.maxAggregateSourceBytes) ||
    limits.maxAggregateSourceBytes < limits.maxSourceBytes ||
    !Number.isInteger(limits.maxFiles) ||
    limits.maxFiles <= 0 ||
    !Number.isInteger(limits.maxAstNodes) ||
    limits.maxAstNodes <= 0 ||
    !Number.isInteger(limits.maxDiagnostics) ||
    limits.maxDiagnostics <= 0 ||
    !Number.isInteger(limits.deadlineMs) ||
    limits.deadlineMs <= 0 ||
    limits.maxConcurrent !== 1
  ) {
    throw new Error('INVALID_PARSER_LIMITS');
  }
  return limits;
}

function byteLength(value: string): number {
  return Buffer.byteLength(value, 'utf8');
}

function sourceKindFor(language: ParserLanguage, relativePath: string): ts.ScriptKind {
  if (relativePath.endsWith('.tsx')) return ts.ScriptKind.TSX;
  if (relativePath.endsWith('.jsx')) return ts.ScriptKind.JSX;
  return language === 'TypeScript' ? ts.ScriptKind.TS : ts.ScriptKind.JS;
}

function position(sourceFile: ts.SourceFile, offset: number): { line: number; column: number } {
  const point = sourceFile.getLineAndCharacterOfPosition(offset);
  return { line: point.line + 1, column: point.character + 1 };
}

function span(sourceFile: ts.SourceFile, node: ts.Node): SourceSpan {
  const startOffset = node.getStart(sourceFile);
  const endOffset = node.getEnd();
  const start = position(sourceFile, startOffset);
  const end = position(sourceFile, endOffset);
  return {
    startOffset,
    endOffset,
    startLine: start.line,
    startColumn: start.column,
    endLine: end.line,
    endColumn: end.column,
  };
}

function displayName(node: ts.Node): string {
  const named = node as ts.NamedDeclaration;
  if (named.name && ts.isIdentifier(named.name)) return named.name.text;
  return '<anonymous>';
}

function symbolKind(node: ts.Node): SymbolKind | undefined {
  if (ts.isClassDeclaration(node)) return 'CLASS';
  if (ts.isMethodDeclaration(node)) return 'METHOD';
  if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node))
    return 'FUNCTION';
  return undefined;
}

function returnCategory(expression: ts.Expression | undefined): string {
  if (!expression) return 'empty';
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression))
    return 'string-literal';
  if (ts.isNumericLiteral(expression)) return 'numeric-literal';
  if (ts.isObjectLiteralExpression(expression)) return 'object-literal';
  if (ts.isArrayLiteralExpression(expression)) return 'array-literal';
  if (ts.isCallExpression(expression)) return 'call-expression';
  if (ts.isIdentifier(expression)) return 'identifier';
  return 'expression';
}

function syntaxFactsFor(node: ts.Node, sourceFile: ts.SourceFile): SyntaxFacts {
  const facts: SyntaxFacts = {};
  if (ts.canHaveModifiers(node)) {
    const modifiers = ts.getModifiers(node) ?? [];
    if (modifiers.length > 0)
      facts.explicitModifiers = modifiers
        .map((modifier) => ts.tokenToString(modifier.kind))
        .filter((value): value is string => Boolean(value));
  }
  let parent = node.parent;
  while (parent) {
    if (ts.isClassDeclaration(parent) || ts.isClassExpression(parent)) {
      if (parent.name) facts.enclosingClass = parent.name.text;
      break;
    }
    parent = parent.parent;
  }
  if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
    facts.classMemberCount = node.members.length;
  }
  if (ts.isFunctionLike(node)) {
    const functionNode = node as ts.FunctionLikeDeclaration;
    facts.parameterNames = functionNode.parameters.map((parameter) =>
      ts.isIdentifier(parameter.name) ? parameter.name.text : '<pattern>',
    );
    facts.parameterCount = functionNode.parameters.length;
    facts.hasBody = Boolean(functionNode.body);
    if (functionNode.body && ts.isBlock(functionNode.body)) {
      facts.emptyBody = functionNode.body.statements.length === 0;
      const categories = new Set<string>();
      const visit = (candidate: ts.Node): void => {
        if (candidate !== node && ts.isFunctionLike(candidate)) return;
        if (ts.isReturnStatement(candidate)) categories.add(returnCategory(candidate.expression));
        ts.forEachChild(candidate, visit);
      };
      visit(functionNode.body);
      if (categories.size > 0) facts.returnCategories = [...categories].sort();
    }
  }
  void sourceFile;
  return facts;
}

function safeDependencyTarget(value: string): string | undefined {
  if (
    value.length === 0 ||
    value.length > 256 ||
    /[^A-Za-z0-9@._/~+-]/.test(value) ||
    value.includes('\\')
  )
    return undefined;
  return value;
}

function safeIdentifier(value: string): string | undefined {
  return /^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)?$/.test(value)
    ? value
    : undefined;
}

function safeRoutePath(value: string): string | undefined {
  if (
    value.length === 0 ||
    value.length > 200 ||
    !value.startsWith('/') ||
    /[\\\r\n]/.test(value) ||
    value.includes('://')
  )
    return undefined;
  const queryIndex = value.search(/[?#]/);
  return queryIndex >= 0 ? `${value.slice(0, queryIndex)}?<redacted>` : value;
}

function expressionName(
  node: ts.Expression | undefined,
  sourceFile: ts.SourceFile,
): string | undefined {
  if (!node) return undefined;
  if (ts.isIdentifier(node)) return safeIdentifier(node.text);
  if (ts.isPropertyAccessExpression(node)) return safeIdentifier(node.getText(sourceFile));
  return undefined;
}

function hasJsx(node: ts.Node): boolean {
  let found = false;
  const visit = (candidate: ts.Node): void => {
    if (found) return;
    if (ts.isJsxElement(candidate) || ts.isJsxSelfClosingElement(candidate)) {
      found = true;
      return;
    }
    ts.forEachChild(candidate, visit);
  };
  visit(node);
  return found;
}

function applicationEvidenceFor(
  node: ts.Node,
  sourceFile: ts.SourceFile,
  knownContainers: ReadonlySet<string>,
  order: number,
): ApplicationSyntaxEvidence[] {
  const facts: ApplicationSyntaxEvidence[] = [];
  const limitations = ['Static syntax evidence only; runtime execution is not verified.'];
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
    const name = safeIdentifier(node.name.text);
    if (name && ts.isCallExpression(node.initializer)) {
      const callee = expressionName(node.initializer.expression, sourceFile);
      if (callee === 'express')
        facts.push({
          kind: 'APPLICATION',
          name,
          container: name,
          span: span(sourceFile, node),
          detectionReason: 'express-application-factory-call',
          observation: 'OBSERVED',
          limitations,
        });
      if (callee === 'express.Router')
        facts.push({
          kind: 'ROUTER',
          name,
          container: name,
          span: span(sourceFile, node),
          detectionReason: 'express-router-factory-call',
          observation: 'OBSERVED',
          limitations,
        });
    }
  }
  if (ts.isClassDeclaration(node) && node.name) {
    const name = node.name.text;
    if (name.endsWith('Controller'))
      facts.push({
        kind: 'CONTROLLER',
        name,
        span: span(sourceFile, node),
        detectionReason: 'controller-name-heuristic',
        observation: 'INFERRED',
        limitations: [
          'Classification is inferred from the declaration name; runtime role is not verified.',
        ],
      });
    if (name.endsWith('Service'))
      facts.push({
        kind: 'SERVICE',
        name,
        span: span(sourceFile, node),
        detectionReason: 'service-name-heuristic',
        observation: 'INFERRED',
        limitations: [
          'Classification is inferred from the declaration name; runtime role is not verified.',
        ],
      });
    if (sourceFile.fileName.endsWith('.tsx') && hasJsx(node))
      facts.push({
        kind: 'FRONTEND_COMPONENT',
        name,
        span: span(sourceFile, node),
        detectionReason: 'tsx-class-with-jsx',
        observation: 'OBSERVED',
        limitations: ['JSX syntax is observed; framework rendering behavior is not verified.'],
      });
  }
  if (ts.isFunctionDeclaration(node) && node.name) {
    const name = node.name.text;
    if (name.endsWith('Controller'))
      facts.push({
        kind: 'CONTROLLER',
        name,
        span: span(sourceFile, node),
        detectionReason: 'controller-name-heuristic',
        observation: 'INFERRED',
        limitations: [
          'Classification is inferred from the declaration name; runtime role is not verified.',
        ],
      });
    if (name.endsWith('Service'))
      facts.push({
        kind: 'SERVICE',
        name,
        span: span(sourceFile, node),
        detectionReason: 'service-name-heuristic',
        observation: 'INFERRED',
        limitations: [
          'Classification is inferred from the declaration name; runtime role is not verified.',
        ],
      });
    if (sourceFile.fileName.endsWith('.tsx') && /^[A-Z]/.test(name) && hasJsx(node))
      facts.push({
        kind: 'FRONTEND_COMPONENT',
        name,
        span: span(sourceFile, node),
        detectionReason: 'tsx-function-with-jsx',
        observation: 'OBSERVED',
        limitations: ['JSX syntax is observed; framework rendering behavior is not verified.'],
      });
  }
  if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
    const container = expressionName(node.expression.expression, sourceFile);
    const method = node.expression.name.text.toLowerCase();
    const known = Boolean(container && knownContainers.has(container));
    if (
      known &&
      container &&
      ['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'all'].includes(method)
    ) {
      const firstArgument = node.arguments[0];
      const routePath =
        firstArgument && ts.isStringLiteral(firstArgument)
          ? safeRoutePath(firstArgument.text)
          : undefined;
      if (routePath) {
        const handler = expressionName(node.arguments[node.arguments.length - 1], sourceFile);
        facts.push({
          kind: 'ROUTE',
          container,
          method: method.toUpperCase(),
          routePath,
          ...(handler ? { handler } : {}),
          order,
          span: span(sourceFile, node),
          detectionReason: 'express-literal-route-registration',
          observation: 'OBSERVED',
          limitations,
        });
        node.arguments.slice(1, -1).forEach((argument) => {
          const middleware = expressionName(argument, sourceFile);
          if (middleware)
            facts.push({
              kind: 'MIDDLEWARE',
              container,
              method: method.toUpperCase(),
              routePath,
              handler: middleware,
              order,
              span: span(sourceFile, argument),
              detectionReason: 'express-route-middleware-argument',
              observation: 'OBSERVED',
              limitations,
            });
        });
      }
    }
    if (known && container && method === 'use') {
      const first = node.arguments[0];
      const mountPath = first && ts.isStringLiteral(first) ? safeRoutePath(first.text) : undefined;
      const targetNode = mountPath ? node.arguments[1] : first;
      const target = expressionName(targetNode, sourceFile);
      if (mountPath && target) {
        facts.push({
          kind: 'MOUNT',
          container,
          mountPath,
          target,
          order,
          span: span(sourceFile, node),
          detectionReason: 'express-router-mount',
          observation: 'OBSERVED',
          limitations,
        });
      } else {
        const middleware = expressionName(targetNode, sourceFile);
        if (middleware)
          facts.push({
            kind: 'MIDDLEWARE',
            container,
            handler: middleware,
            order,
            span: span(sourceFile, node),
            detectionReason: 'express-application-middleware-registration',
            observation: 'OBSERVED',
            limitations,
          });
        if (targetNode && (ts.isFunctionExpression(targetNode) || ts.isArrowFunction(targetNode))) {
          const parameterCount = targetNode.parameters.length;
          facts.push({
            kind: 'MIDDLEWARE',
            container,
            handler: '<inline>',
            order,
            span: span(sourceFile, targetNode),
            detectionReason:
              parameterCount === 4
                ? 'express-error-middleware-candidate'
                : 'express-inline-middleware',
            observation: 'OBSERVED',
            limitations,
          });
        }
      }
    }
  }
  return facts;
}

function boundaryEvidenceFor(
  node: ts.Node,
  sourceFile: ts.SourceFile,
  knownModels: ReadonlySet<string>,
  knownMongoose: boolean,
): BoundarySyntaxEvidence[] {
  const facts: BoundarySyntaxEvidence[] = [];
  const enclosingFunctionName = (): string | undefined => {
    let parent = node.parent;
    while (parent) {
      if (ts.isFunctionDeclaration(parent) && parent.name) return parent.name.text;
      if (ts.isFunctionExpression(parent) || ts.isArrowFunction(parent)) return '<anonymous>';
      parent = parent.parent;
    }
    return undefined;
  };
  const limitations = [
    'Static syntax evidence only; runtime behavior and database state are not verified.',
  ];
  if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
    const moduleName = node.moduleSpecifier.text;
    if (moduleName === 'mongoose' || moduleName === 'mongodb') {
      facts.push({
        kind: 'DATABASE_LIBRARY',
        target: moduleName,
        scope: 'MODULE',
        span: span(sourceFile, node),
        detectionReason: 'supported-database-library-import',
        observation: 'OBSERVED',
        limitations,
      });
    }
    if (/^(passport|jsonwebtoken|bcrypt|argon2)$/.test(moduleName)) {
      facts.push({
        kind: 'AUTHENTICATION_LIBRARY',
        target: moduleName,
        scope: 'MODULE',
        span: span(sourceFile, node),
        detectionReason: 'supported-authentication-library-import',
        observation: 'OBSERVED',
        limitations: ['A library reference does not establish effective authentication.'],
      });
    }
    if (/^(axios|node-fetch|got|undici)$/.test(moduleName)) {
      facts.push({
        kind: 'EXTERNAL_INTEGRATION_LIBRARY',
        target: moduleName,
        scope: 'MODULE',
        span: span(sourceFile, node),
        detectionReason: 'supported-http-client-import',
        observation: 'OBSERVED',
        limitations: ['A client reference does not establish a successful external request.'],
      });
    }
  }
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
    const name = safeIdentifier(node.name.text);
    if (name && ts.isCallExpression(node.initializer)) {
      const callee = expressionName(node.initializer.expression, sourceFile);
      if (knownMongoose || callee === 'mongoose.Schema') {
        if (callee === 'mongoose.Schema' || callee === 'Schema') {
          facts.push({
            kind: 'DATABASE_SCHEMA',
            name,
            scope: 'MODEL',
            span: span(sourceFile, node),
            detectionReason: 'mongoose-schema-declaration',
            observation: 'OBSERVED',
            limitations,
          });
        }
        if (callee === 'mongoose.model' || callee === 'model') {
          facts.push({
            kind: 'DATABASE_MODEL',
            name,
            ...(node.initializer.arguments[1] && ts.isIdentifier(node.initializer.arguments[1])
              ? { schemaName: node.initializer.arguments[1].text }
              : {}),
            scope: 'MODEL',
            span: span(sourceFile, node),
            detectionReason: 'mongoose-model-declaration',
            observation: 'OBSERVED',
            limitations,
          });
        }
      }
    }
    if (name && ts.isNewExpression(node.initializer)) {
      const callee = expressionName(node.initializer.expression, sourceFile);
      if (knownMongoose && (callee === 'mongoose.Schema' || callee === 'Schema')) {
        facts.push({
          kind: 'DATABASE_SCHEMA',
          name,
          scope: 'MODEL',
          span: span(sourceFile, node),
          detectionReason: 'mongoose-schema-declaration',
          observation: 'OBSERVED',
          limitations,
        });
      }
    }
  }
  if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && node.name.text === 'ref') {
    const target = ts.isStringLiteral(node.initializer)
      ? safeIdentifier(node.initializer.text)
      : undefined;
    if (target) {
      let schemaName: string | undefined;
      let fieldPath: string | undefined;
      let parent: ts.Node | undefined = node.parent;
      while (parent) {
        if (ts.isPropertyAssignment(parent) && ts.isIdentifier(parent.name)) {
          fieldPath = parent.name.text;
        }
        if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
          schemaName = parent.name.text;
          break;
        }
        parent = parent.parent;
      }
      facts.push({
        kind: 'DATABASE_RELATIONSHIP',
        name: 'ref',
        target,
        ...(schemaName ? { schemaName } : {}),
        ...(fieldPath ? { fieldPath } : {}),
        scope: 'MODEL',
        span: span(sourceFile, node),
        detectionReason: 'mongoose-schema-ref-metadata',
        observation: 'OBSERVED',
        limitations: [
          'Declared reference metadata is observed; model resolution and database integrity are not verified.',
        ],
      });
    }
  }
  if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
    const container = expressionName(node.expression.expression, sourceFile);
    const method = node.expression.name.text;
    const lowerMethod = method.toLowerCase();
    if (container && knownModels.has(container)) {
      const classifications: Record<string, BoundarySyntaxEvidence['classification']> = {
        find: 'READ',
        findone: 'READ',
        findbyid: 'READ',
        create: 'CREATE',
        insertmany: 'CREATE',
        updateone: 'UPDATE',
        updatemany: 'UPDATE',
        findbyidandupdate: 'UPDATE',
        deleteone: 'DELETE',
        deletemany: 'DELETE',
        aggregate: 'AGGREGATION',
      };
      const classification = classifications[lowerMethod];
      if (classification) {
        const operationFact: BoundarySyntaxEvidence = {
          kind: 'DATABASE_OPERATION',
          name: container,
          target: container,
          operation: method,
          classification,
          scope: 'MODEL',
          span: span(sourceFile, node),
          detectionReason: 'mongoose-model-operation',
          observation: 'OBSERVED',
          limitations,
        };
        const enclosingFunction = enclosingFunctionName();
        if (enclosingFunction) operationFact.enclosingFunction = enclosingFunction;
        facts.push(operationFact);
      }
    }
    const isSupportedJwtVerify =
      method === 'verify' && ['jwt', 'jsonwebtoken'].includes(container ?? '');
    if (
      container &&
      (['authenticate', 'isAuthenticated', 'authorize', 'requireAuth'].includes(method) ||
        isSupportedJwtVerify)
    ) {
      facts.push({
        kind: method.toLowerCase().includes('author') ? 'AUTHORIZATION' : 'AUTHENTICATION',
        name: isSupportedJwtVerify ? `${container}.${method}` : method,
        scope: 'ROUTE',
        span: span(sourceFile, node),
        detectionReason: isSupportedJwtVerify
          ? 'supported-jwt-verify-call'
          : 'authentication-or-authorization-call-reference',
        observation: isSupportedJwtVerify ? 'OBSERVED' : 'INFERRED',
        limitations: [
          'The registration or call does not prove security effectiveness or token validity.',
        ],
      });
    }
    if (container && ['on', 'once', 'addListener'].includes(lowerMethod)) {
      facts.push({
        kind: 'EVENT_REGISTRATION',
        name: container,
        target: safeIdentifier(expressionName(node.arguments[0], sourceFile) ?? '') ?? '<event>',
        scope: 'MODULE',
        span: span(sourceFile, node),
        detectionReason: 'event-listener-registration',
        observation: 'INFERRED',
        limitations: [
          'Static registration evidence; runtime emission and delivery are not verified.',
        ],
      });
    }
    if (container && ['emit', 'dispatchEvent'].includes(lowerMethod)) {
      facts.push({
        kind: 'EVENT_EMISSION',
        name: container,
        target: safeIdentifier(expressionName(node.arguments[0], sourceFile) ?? '') ?? '<event>',
        scope: 'MODULE',
        span: span(sourceFile, node),
        detectionReason: 'event-emission-call',
        observation: 'OBSERVED',
        limitations: ['Static emission evidence; runtime delivery is not verified.'],
      });
    }
    if (
      container &&
      ['get', 'post', 'put', 'patch', 'delete', 'request'].includes(lowerMethod) &&
      ['axios', 'http', 'https', 'fetch'].includes(container)
    ) {
      facts.push({
        kind: 'EXTERNAL_INTEGRATION',
        name: container,
        operation: method,
        scope: 'MODULE',
        span: span(sourceFile, node),
        detectionReason: 'supported-http-client-call',
        observation: 'OBSERVED',
        limitations: ['Destination and request success are not verified.'],
      });
    }
  }
  if (
    ts.isFunctionDeclaration(node) &&
    node.name &&
    node.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword)
  ) {
    facts.push({
      kind: 'ASYNC_FUNCTION',
      name: node.name.text,
      scope: 'MODULE',
      span: span(sourceFile, node),
      detectionReason: 'async-function-declaration',
      observation: 'OBSERVED',
      limitations: ['Async syntax does not establish scheduling or completion.'],
    });
  }
  if (ts.isAwaitExpression(node)) {
    facts.push({
      kind: 'AWAIT_EXPRESSION',
      name: 'await',
      scope: 'MODULE',
      span: span(sourceFile, node),
      detectionReason: 'await-expression',
      observation: 'OBSERVED',
      limitations: ['Await syntax does not establish runtime ordering beyond the declaration.'],
    });
  }
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    ['setTimeout', 'setInterval', 'queueMicrotask'].includes(node.expression.text)
  ) {
    facts.push({
      kind: 'JOB',
      name: node.expression.text,
      operation: node.expression.text,
      scope: 'MODULE',
      span: span(sourceFile, node),
      detectionReason: 'timer-or-microtask-registration',
      observation: 'OBSERVED',
      limitations: ['Registration is observed; execution timing and completion are not verified.'],
    });
  }
  return facts;
}

function enclosingFunctionNameForRule(node: ts.Node): string | undefined {
  let parent = node.parent;
  while (parent) {
    if (ts.isFunctionDeclaration(parent) && parent.name) return parent.name.text;
    if (ts.isFunctionExpression(parent) || ts.isArrowFunction(parent)) return '<anonymous>';
    parent = parent.parent;
  }
  return undefined;
}

function processIsShadowed(node: ts.Node, sourceFile: ts.SourceFile): boolean {
  const topLevelShadowed = sourceFile.statements.some((statement) => {
    if (ts.isVariableStatement(statement))
      return statement.declarationList.declarations.some(
        (declaration) => ts.isIdentifier(declaration.name) && declaration.name.text === 'process',
      );
    if (ts.isImportDeclaration(statement)) {
      const clause = statement.importClause;
      return Boolean(
        clause?.name?.text === 'process' ||
        (clause?.namedBindings &&
          ts.isNamedImports(clause.namedBindings) &&
          clause.namedBindings.elements.some((element) => element.name.text === 'process')),
      );
    }
    return false;
  });
  if (topLevelShadowed) return true;
  let parent = node.parent;
  while (parent) {
    if (
      ts.isFunctionLike(parent) &&
      parent.parameters.some(
        (parameter) => ts.isIdentifier(parameter.name) && parameter.name.text === 'process',
      )
    )
      return true;
    parent = parent.parent;
  }
  return false;
}

function environmentReferenceFor(
  node: ts.Node,
): { name?: string; accessPattern?: 'DOT' | 'LITERAL_BRACKET'; dynamic: boolean } | undefined {
  if (ts.isPropertyAccessExpression(node)) {
    if (
      ts.isPropertyAccessExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      node.expression.expression.text === 'process' &&
      node.expression.name.text === 'env'
    )
      return { name: node.name.text, accessPattern: 'DOT', dynamic: false };
  }
  if (ts.isElementAccessExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
    const env = node.expression;
    if (
      ts.isIdentifier(env.expression) &&
      env.expression.text === 'process' &&
      env.name.text === 'env'
    ) {
      if (node.argumentExpression && ts.isStringLiteral(node.argumentExpression)) {
        const name = node.argumentExpression.text;
        return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name)
          ? { name, accessPattern: 'LITERAL_BRACKET', dynamic: false }
          : { dynamic: true };
      }
      return { dynamic: true };
    }
  }
  return undefined;
}

function configurationEvidenceFor(
  node: ts.Node,
  sourceFile: ts.SourceFile,
): { evidence: ConfigurationSyntaxEvidence[]; unsupported: string[] } {
  const evidence: ConfigurationSyntaxEvidence[] = [];
  const unsupported: string[] = [];
  const limitations = [
    'Reference identity is reported without reading the environment or inferring a required value.',
    'Dynamic keys and shadowed process identifiers are not resolved.',
  ];
  const environment = environmentReferenceFor(node);
  if (environment) {
    if (processIsShadowed(node, sourceFile)) unsupported.push('SHADOWED_PROCESS_IDENTIFIER');
    else if (environment.dynamic) unsupported.push('DYNAMIC_ENVIRONMENT_KEY');
    else if (environment.name && environment.accessPattern) {
      evidence.push({
        kind: 'ENVIRONMENT_REFERENCE',
        name: environment.name,
        accessPattern: environment.accessPattern,
        sourceSpan: span(sourceFile, node),
        detectionReason:
          environment.accessPattern === 'DOT'
            ? 'process-env-property-reference'
            : 'process-env-literal-bracket-reference',
        observation: 'OBSERVED',
        limitations,
      });
    }
  }
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
    const name = node.name.text;
    if (
      /^(config|configuration|settings|options)$/i.test(name) &&
      (ts.isObjectLiteralExpression(node.initializer) ||
        (ts.isCallExpression(node.initializer) &&
          expressionName(node.initializer.expression, sourceFile) === 'defineConfig'))
    ) {
      evidence.push({
        kind: 'CONFIG_DECLARATION',
        name,
        sourceSpan: span(sourceFile, node),
        detectionReason: 'supported-static-configuration-declaration',
        observation: 'OBSERVED',
        limitations: [
          'Declaration identity is reported without exposing literal values or proving runtime loading.',
        ],
      });
    }
  }
  return { evidence, unsupported };
}

function businessRuleEvidenceFor(
  node: ts.Node,
  sourceFile: ts.SourceFile,
): BusinessRuleSyntaxEvidence[] {
  const facts: BusinessRuleSyntaxEvidence[] = [];
  const limitations = [
    'Candidate classification is syntax-based; business meaning and runtime behavior are not verified.',
    'Literal values and sensitive error messages are intentionally excluded.',
  ];
  const enclosingFunction = enclosingFunctionNameForRule(node);
  if (ts.isIfStatement(node)) {
    const condition = node.expression;
    const isComparison = ts.isBinaryExpression(condition);
    const isGuard = ts.isPrefixUnaryExpression(condition) || ts.isIdentifier(condition);
    const thenStatement = node.thenStatement;
    const throws =
      ts.isThrowStatement(thenStatement) ||
      (ts.isBlock(thenStatement) && thenStatement.statements.some(ts.isThrowStatement));
    const returns =
      ts.isReturnStatement(thenStatement) ||
      (ts.isBlock(thenStatement) && thenStatement.statements.some(ts.isReturnStatement));
    const kind: BusinessRuleSyntaxKind = throws
      ? 'CONDITIONAL_EXCEPTION'
      : returns
        ? 'EARLY_RETURN'
        : isComparison
          ? 'CONDITIONAL_COMPARISON'
          : isGuard
            ? 'GUARD_CLAUSE'
            : 'VALIDATION_CHECK';
    const conditionCategory = throws
      ? 'EXCEPTION'
      : returns
        ? 'EARLY_RETURN'
        : isComparison
          ? 'COMPARISON'
          : isGuard
            ? 'GUARD'
            : 'VALIDATION';
    facts.push({
      kind,
      conditionCategory,
      ...(enclosingFunction ? { enclosingFunction } : {}),
      sourceSpan: span(sourceFile, node),
      detectionReason: `conditional-${kind.toLocaleLowerCase().replaceAll('_', '-')}`,
      explanation:
        kind === 'CONDITIONAL_EXCEPTION'
          ? 'A conditional branch throws an exception candidate.'
          : kind === 'EARLY_RETURN'
            ? 'A conditional branch returns before the enclosing function continues.'
            : kind === 'GUARD_CLAUSE'
              ? 'A conditional guard controls whether the enclosing function continues.'
              : kind === 'CONDITIONAL_COMPARISON'
                ? 'A conditional comparison was observed as a possible rule candidate.'
                : 'A conditional validation candidate was observed.',
      classification: 'INFERRED',
      limitations,
    });
  }
  if (ts.isCallExpression(node)) {
    const target = ts.isPropertyAccessExpression(node.expression)
      ? node.expression.name.text
      : ts.isIdentifier(node.expression)
        ? node.expression.text
        : undefined;
    if (target && /^(validate|parse|assert|isValid|safeParse)$/i.test(target)) {
      facts.push({
        kind: 'VALIDATION_LIBRARY',
        conditionCategory: 'VALIDATION',
        ...(enclosingFunction ? { enclosingFunction } : {}),
        sourceSpan: span(sourceFile, node),
        detectionReason: 'supported-validation-call-reference',
        explanation:
          'A supported validation-style call was observed; its semantics are not evaluated.',
        classification: 'OBSERVED',
        limitations,
      });
    }
  }
  return facts;
}

function exportModifier(node: ts.Node): boolean {
  return (
    ts.canHaveModifiers(node) &&
    (ts.getModifiers(node) ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
  );
}

function importedNames(declaration: ts.ImportDeclaration): string[] {
  const clause = declaration.importClause;
  if (!clause) return [];
  const names: string[] = [];
  if (clause.name) names.push('default');
  if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings)) names.push('*');
  if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
    for (const element of clause.namedBindings.elements)
      names.push(element.propertyName?.text ?? element.name.text);
  }
  return names.sort();
}

function dependencyFactsFor(node: ts.Node, sourceFile: ts.SourceFile): DependencySyntaxEvidence[] {
  const facts: DependencySyntaxEvidence[] = [];
  if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
    const target = safeDependencyTarget(node.moduleSpecifier.text);
    if (target)
      facts.push({
        kind: 'IMPORT',
        target,
        importedNames: importedNames(node),
        span: span(sourceFile, node),
        detectionReason: 'static-import-declaration',
      });
  }
  if (
    ts.isExportDeclaration(node) &&
    node.moduleSpecifier &&
    ts.isStringLiteral(node.moduleSpecifier)
  ) {
    const target = safeDependencyTarget(node.moduleSpecifier.text);
    if (target)
      facts.push({
        kind: 'EXPORT',
        target,
        span: span(sourceFile, node),
        detectionReason: 'static-re-export-declaration',
      });
  }
  if (ts.isExportAssignment(node))
    facts.push({
      kind: 'EXPORT',
      target: '<default>',
      span: span(sourceFile, node),
      detectionReason: 'default-export-assignment',
    });
  if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) && exportModifier(node)) {
    const name = node.name?.text;
    if (name)
      facts.push({
        kind: 'EXPORT',
        target: name,
        span: span(sourceFile, node),
        detectionReason: 'exported-declaration',
      });
  }
  if (ts.isVariableStatement(node) && exportModifier(node)) {
    for (const declaration of node.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name))
        facts.push({
          kind: 'EXPORT',
          target: declaration.name.text,
          span: span(sourceFile, node),
          detectionReason: 'exported-variable',
        });
    }
  }
  if (ts.isCallExpression(node)) {
    const firstArgument = node.arguments[0];
    if (
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'require' &&
      node.arguments.length === 1 &&
      firstArgument !== undefined &&
      ts.isStringLiteral(firstArgument)
    ) {
      const target = safeDependencyTarget(firstArgument.text);
      if (target)
        facts.push({
          kind: 'COMMONJS_REQUIRE',
          target,
          span: span(sourceFile, node),
          detectionReason: 'literal-commonjs-require',
        });
    } else {
      const callTarget = ts.isIdentifier(node.expression)
        ? node.expression.text
        : ts.isPropertyAccessExpression(node.expression)
          ? node.expression.getText(sourceFile).replace(/\s+/g, '')
          : undefined;
      const target = callTarget ? safeDependencyTarget(callTarget) : undefined;
      if (target)
        facts.push({
          kind: 'CALL_SITE',
          target,
          span: span(sourceFile, node),
          detectionReason: 'syntactic-call-expression',
        });
    }
  }
  return facts;
}

function createResult(input: InMemorySourceInput, limits: ParserLimits): ParserResult {
  return {
    schemaVersion: PARSER_SCHEMA_VERSION,
    projectId: input.projectId,
    relativePath: input.relativePath,
    snapshotId: input.snapshotId,
    language:
      input.language === 'JavaScript' || input.language === 'TypeScript'
        ? input.language
        : 'UNKNOWN',
    status: 'COMPLETED',
    symbols: [],
    dependencies: [],
    application: [],
    boundaries: [],
    configuration: [],
    businessRules: [],
    unsupportedPatterns: [],
    diagnostics: [],
    limitations: [
      'Syntax-only analysis; semantic resolution and runtime behavior are not evaluated.',
      'Connected project source acquisition remains blocked pending a broader security gate.',
    ],
    limits,
  };
}

class TypeScriptSyntaxAdapter implements ParserAdapter {
  readonly id = 'typescript-compiler-syntax';

  constructor(readonly language: ParserLanguage) {}

  parse(
    input: InMemorySourceInput,
    overrides?: Partial<ParserLimits>,
    signal?: AbortSignal,
  ): ParserResult {
    const limits = effectiveLimits(overrides);
    const result = createResult(input, limits);
    if (input.sourceKind !== 'IN_MEMORY_SYNTHETIC') {
      result.status = 'BLOCKED';
      result.diagnostics.push('UNSUPPORTED_SOURCE_AUTHORIZATION');
      return result;
    }
    const sourceBytes = byteLength(input.content);
    if (sourceBytes > limits.maxSourceBytes) {
      result.status = 'PARTIAL';
      result.diagnostics.push('SOURCE_SIZE_LIMIT');
      return result;
    }
    if (signal?.aborted) {
      result.status = 'CANCELLED';
      result.diagnostics.push('CANCELLED');
      return result;
    }
    const startedAt = Date.now();
    const sourceFile = ts.createSourceFile(
      input.relativePath,
      input.content,
      ts.ScriptTarget.Latest,
      true,
      sourceKindFor(input.language as ParserLanguage, input.relativePath),
    );
    const diagnostics =
      ts.transpileModule(input.content, {
        compilerOptions: { target: ts.ScriptTarget.ES2022 },
        reportDiagnostics: true,
        fileName: input.relativePath,
      }).diagnostics ?? [];
    if (diagnostics.length > 0) {
      result.diagnostics = diagnostics
        .slice(0, limits.maxDiagnostics)
        .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, ' '));
      result.status = 'PARTIAL';
    }
    let nodeCount = 0;
    let cancelled = false;
    const knownContainers = new Set<string>();
    const knownModels = new Set<string>();
    const knownMongoose = input.content.includes('mongoose');
    const visit = (node: ts.Node): void => {
      nodeCount += 1;
      if (nodeCount > limits.maxAstNodes || Date.now() - startedAt > limits.deadlineMs) {
        result.status = 'PARTIAL';
        if (!result.diagnostics.includes('PARSER_LIMIT')) result.diagnostics.push('PARSER_LIMIT');
        return;
      }
      if (signal?.aborted) {
        cancelled = true;
        return;
      }
      const kind = symbolKind(node);
      if (kind) {
        const itemSpan = span(sourceFile, node);
        const name = displayName(node);
        result.symbols.push({
          projectId: input.projectId,
          relativePath: input.relativePath,
          symbolId: `${input.projectId}:${input.relativePath}:${itemSpan.startOffset}:${kind}:${name}`,
          name,
          kind,
          parserVersion: PARSER_VERSION,
          snapshotId: input.snapshotId,
          span: itemSpan,
          syntaxFacts: syntaxFactsFor(node, sourceFile),
          status: 'OBSERVED',
          diagnostics: [],
          limitations: ['Syntax-only symbol fact; overload and runtime identity are not resolved.'],
        });
      }
      result.dependencies.push(...dependencyFactsFor(node, sourceFile));
      const applicationFacts = applicationEvidenceFor(node, sourceFile, knownContainers, nodeCount);
      result.application.push(...applicationFacts);
      const boundaryFacts = boundaryEvidenceFor(node, sourceFile, knownModels, knownMongoose);
      result.boundaries.push(...boundaryFacts);
      const configurationFacts = configurationEvidenceFor(node, sourceFile);
      result.configuration.push(...configurationFacts.evidence);
      result.unsupportedPatterns.push(...configurationFacts.unsupported);
      result.businessRules.push(...businessRuleEvidenceFor(node, sourceFile));
      for (const fact of boundaryFacts) {
        if (fact.kind === 'DATABASE_MODEL' && fact.name) knownModels.add(fact.name);
      }
      for (const fact of applicationFacts) {
        if ((fact.kind === 'APPLICATION' || fact.kind === 'ROUTER') && fact.container)
          knownContainers.add(fact.container);
      }
      ts.forEachChild(node, visit);
    };
    // Do not publish recovered facts for a diagnostic-bearing parse. The
    // bounded parser result still reports the diagnostic and PARTIAL state.
    if (result.status !== 'PARTIAL') visit(sourceFile);
    const modelBySchema = new Map(
      result.boundaries
        .filter((fact) => fact.kind === 'DATABASE_MODEL' && fact.name && fact.schemaName)
        .map((fact) => [fact.schemaName as string, fact.name as string]),
    );
    for (const fact of result.boundaries) {
      if (fact.kind !== 'DATABASE_RELATIONSHIP') continue;
      const sourceModel = fact.schemaName ? modelBySchema.get(fact.schemaName) : undefined;
      if (sourceModel) fact.sourceModel = sourceModel;
      fact.resolutionStatus =
        fact.target && knownModels.has(fact.target) ? 'RESOLVED' : 'UNRESOLVED';
    }
    if (cancelled) {
      result.status = 'CANCELLED';
      result.diagnostics.push('CANCELLED');
    }
    result.symbols.sort(
      (left, right) =>
        left.span.startOffset - right.span.startOffset ||
        left.kind.localeCompare(right.kind) ||
        left.name.localeCompare(right.name),
    );
    result.dependencies.sort(
      (left, right) =>
        left.span.startOffset - right.span.startOffset ||
        left.kind.localeCompare(right.kind) ||
        left.target.localeCompare(right.target),
    );
    result.application.sort(
      (left, right) =>
        left.span.startOffset - right.span.startOffset ||
        left.kind.localeCompare(right.kind) ||
        (left.name ?? left.handler ?? '').localeCompare(right.name ?? right.handler ?? ''),
    );
    result.boundaries.sort(
      (left, right) =>
        left.span.startOffset - right.span.startOffset ||
        left.kind.localeCompare(right.kind) ||
        (left.name ?? '').localeCompare(right.name ?? ''),
    );
    result.configuration.sort(
      (left, right) =>
        left.sourceSpan.startOffset - right.sourceSpan.startOffset ||
        left.kind.localeCompare(right.kind) ||
        left.name.localeCompare(right.name),
    );
    result.businessRules.sort(
      (left, right) =>
        left.sourceSpan.startOffset - right.sourceSpan.startOffset ||
        left.kind.localeCompare(right.kind),
    );
    result.unsupportedPatterns = [...new Set(result.unsupportedPatterns)].sort();
    return result;
  }
}

export class ParserCapabilityRegistry {
  private readonly adapters = new Map<ParserLanguage, ParserAdapter>([
    ['JavaScript', new TypeScriptSyntaxAdapter('JavaScript')],
    ['TypeScript', new TypeScriptSyntaxAdapter('TypeScript')],
  ]);

  list(): ParserLanguage[] {
    return [...this.adapters.keys()];
  }

  parse(
    input: InMemorySourceInput,
    limits?: Partial<ParserLimits>,
    signal?: AbortSignal,
  ): ParserResult {
    const adapter = this.adapters.get(input.language as ParserLanguage);
    if (!adapter) {
      return {
        schemaVersion: PARSER_SCHEMA_VERSION,
        projectId: input.projectId,
        relativePath: input.relativePath,
        snapshotId: input.snapshotId,
        language: 'UNKNOWN',
        status: 'BLOCKED',
        symbols: [],
        dependencies: [],
        application: [],
        boundaries: [],
        configuration: [],
        businessRules: [],
        unsupportedPatterns: [],
        diagnostics: ['UNSUPPORTED_LANGUAGE'],
        limitations: ['No parser adapter is enabled for this language.'],
        limits: effectiveLimits(limits),
      };
    }
    return adapter.parse(input, limits, signal);
  }
}

export function connectedSourceParsingGate(): BlockedConnectedSourceResult {
  return {
    status: 'BLOCKED',
    code: 'UNSUPPORTED_SAFE_SOURCE_ACQUISITION',
    reason:
      'The current native boundary supports bounded metadata and approved manifests, not arbitrary source-byte acquisition.',
  };
}
