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

function sourceKindFor(language: ParserLanguage): ts.ScriptKind {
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
      sourceKindFor(input.language as ParserLanguage),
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
      ts.forEachChild(node, visit);
    };
    if (result.status !== 'PARTIAL') visit(sourceFile);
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
