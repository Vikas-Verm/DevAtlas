<script setup lang="ts">
import { buildDependencyAnalysisRequest } from './dependency-contract';
import { buildModuleProjection, summarizeArchitectureAreas } from './architecture-modules';
import { fitGraph, layoutModules, MIN_USER_ZOOM, NODE_WIDTH } from './architecture-layout';
import { paginateProjects } from './workspace-pagination';
import {
  buildArchitectureProjection,
  oneHopNodeIds,
  traceArchitecture,
  type ArchitectureEdge,
  type ArchitectureNode,
  type ArchitectureProjection,
} from './architecture-graph';
import { isInspectorEvidenceCompatible, type InspectorAnalysisKind } from './inspector-selection';
import { TERMINOLOGY } from './terminology';
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  MODULE_REGISTRY,
  NAVIGATION_GROUPS,
  searchModules,
  type ModuleRegistryEntry,
  type NavigationGroup,
} from '@devatlas/module-registry';

type ProjectRole = 'FRONTEND' | 'BACKEND' | 'FULL_STACK' | 'OTHER';
interface ProjectSession {
  projectId: string;
  workspaceId: string;
  name: string;
  role: ProjectRole;
  state: 'ACTIVE' | 'STALE' | 'ARCHIVED';
  sessionState: 'ACTIVE' | 'REVOKED';
  grantId: string;
  folderState?: 'AVAILABLE' | 'MISSING' | 'INACCESSIBLE' | 'UNKNOWN';
}
interface WorkspaceState {
  workspace?: { workspaceId: string; name: string; state: string };
  projects: ProjectSession[];
  activeProjectCount: number;
  registeredProjectCount: number;
  readOnly: true;
  storageStatus?: string;
}
interface ProjectObservation {
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED';
  fileCount: number;
  directoryCount: number;
  languageHints: string[];
  declaredFrameworks: string[];
  manifests: Array<{ path: string; kind: string }>;
  gitMarkerPresent: boolean;
  completedAt: string;
  limitReached?: string;
  errors: string[];
  limits: { maxDepth: number; maxEntries: number };
  adapterEvidence: Array<{
    kind: 'LANGUAGE' | 'FRAMEWORK';
    value: string;
    status: 'SUPPORTED' | 'UNKNOWN' | 'UNSUPPORTED';
    evidencePath: string;
    reason: string;
  }>;
}
interface ProjectStructureSnapshot {
  schemaVersion: string;
  projectId: string;
  snapshotId: string;
  observationId: string;
  observedAt: string;
  root: 'PROJECT_ROOT';
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED';
  entries: Array<{
    entryId: string;
    relativePath: string;
    kind: 'DIRECTORY' | 'FILE';
    parentEntryId?: string;
    extension?: string;
  }>;
  limits: { maxDepth: number; maxEntries: number };
  limitReached?: string;
  errors: string[];
}
interface SymbolEvidence {
  projectId: string;
  relativePath: string;
  symbolId: string;
  name: string;
  kind: 'FUNCTION' | 'CLASS' | 'METHOD';
  parserVersion: string;
  snapshotId: string;
  span: { startLine: number; startColumn: number; endLine: number; endColumn: number };
  syntaxFacts?: {
    parameterNames?: string[];
    parameterCount?: number;
    explicitModifiers?: string[];
    hasBody?: boolean;
    emptyBody?: boolean;
    returnCategories?: string[];
    enclosingClass?: string;
    classMemberCount?: number;
  };
}
interface SourceAnalysisResult {
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED' | 'BLOCKED';
  files: Array<{ relativePath: string; sha256: string; parser: { symbols: SymbolEvidence[] } }>;
  analyzedEntryCount?: number;
  rejectedEntries?: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage?: CoverageReport;
}
interface CoverageReport {
  analysisKind: string;
  snapshotId: string;
  state: string;
  counts: {
    observedStructureEntries: number;
    eligibleSourceFiles: number;
    acquiredInputs: number;
    parsedInputs: number;
    reusedCompatibleFacts: number;
    excludedByPolicy: number;
    unsupportedInputs: number;
    unavailableInputs: number;
    failedInputs: number;
    unobservedInputs: number | null;
    unsupportedPatternCount: number;
  };
  ratio?: { numerator: number; denominator: number; unit: string; scope: string; percent: number };
  diagnostics: Array<{
    category: string;
    code: string;
    message: string;
    relativeSourcePath?: string;
    nextAction: string;
  }>;
  limitations: string[];
}
interface DependencyRelationship {
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  relationshipType: 'IMPORT' | 'EXPORT' | 'COMMONJS_REQUIRE' | 'CALL_SITE';
  dependencyTarget: string;
  resolvedTarget?: string;
  sourceLocation: { startLine: number; startColumn: number; endLine: number; endColumn: number };
  resolutionStatus: 'RESOLVED_INTERNAL' | 'EXTERNAL' | 'UNRESOLVED' | 'AMBIGUOUS';
  detectionReason: string;
  importedNames?: string[];
  limitations: string[];
}
interface DependencyAnalysisResult {
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED' | 'BLOCKED';
  relationships: DependencyRelationship[];
  internalRelationshipCount: number;
  externalDependencyCount: number;
  unresolvedRelationshipCount: number;
  analyzedFileCount: number;
  rejectedEntries: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage?: CoverageReport;
}
interface CrossRepositoryEvidence {
  id: string;
  sourceProjectId: string;
  targetProjectId: string;
  sourceRevision: string;
  targetRevision: string;
  packageIdentity: string;
  dependencyTarget: string;
  sourceRelativePath: string;
  status: 'SUPPORTED' | 'AMBIGUOUS' | 'UNRESOLVED' | 'INVALIDATED';
  detectionReason: string;
  limitations: string[];
}
interface ApplicationEvidenceRow {
  id: string;
  projectId: string;
  snapshotId: string;
  evidenceKind: string;
  kind: string;
  name?: string;
  method?: string;
  declaredPath?: string;
  composedPath?: string;
  mountPath?: string;
  routePath?: string;
  target?: string;
  handler?: string;
  container?: string;
  order?: number;
  relativeSourcePath: string;
  observation: 'OBSERVED' | 'INFERRED';
  resolutionStatus?: 'RESOLVED' | 'UNRESOLVED' | 'AMBIGUOUS';
  sourceLocation: { startLine: number; startColumn: number; endLine: number; endColumn: number };
  sourceRevision: string;
  detectionReason: string;
  limitations: string[];
}
interface ApplicationAnalysisResult {
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED' | 'BLOCKED';
  routes: ApplicationEvidenceRow[];
  middleware: ApplicationEvidenceRow[];
  controllers: ApplicationEvidenceRow[];
  services: ApplicationEvidenceRow[];
  frontendComponents: ApplicationEvidenceRow[];
  applications: ApplicationEvidenceRow[];
  routers: ApplicationEvidenceRow[];
  mounts: ApplicationEvidenceRow[];
  routeRegistrationCount: number;
  uniqueEndpointCount: number;
  middlewareCount: number;
  controllerCount: number;
  serviceCount: number;
  frontendComponentCount: number;
  analyzedFileCount: number;
  rejectedEntries: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage?: CoverageReport;
}
interface DataBoundaryEvidence {
  id: string;
  evidenceKind: string;
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  name?: string;
  target?: string;
  operation?: string;
  schemaName?: string;
  fieldPath?: string;
  sourceModel?: string;
  resolutionStatus?: 'RESOLVED' | 'UNRESOLVED';
  classification?: string;
  scope?: string;
  enclosingFunction?: string;
  sourceLocation: { startLine: number; startColumn: number; endLine: number; endColumn: number };
  detectionReason: string;
  observation: 'OBSERVED' | 'INFERRED';
  limitations: string[];
}
interface DataBoundariesAnalysisResult {
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED' | 'BLOCKED';
  evidence: DataBoundaryEvidence[];
  counts: Record<string, number>;
  analyzedFileCount: number;
  rejectedEntries: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage?: CoverageReport;
}
interface ConfigurationEvidence {
  id: string;
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  referenceKind: string;
  name: string;
  accessPattern?: string;
  sourceLocation: { startLine: number; startColumn: number; endLine: number; endColumn: number };
  detectionReason: string;
  observation: 'OBSERVED' | 'INFERRED';
  limitations: string[];
}
interface BusinessRuleEvidence {
  id: string;
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  ruleKind: string;
  conditionCategory: string;
  enclosingFunction?: string;
  sourceLocation: { startLine: number; startColumn: number; endLine: number; endColumn: number };
  detectionReason: string;
  explanation: string;
  classification: 'OBSERVED' | 'INFERRED';
  limitations: string[];
}
interface RuntimeDependencyEvidence {
  id: string;
  sourceEvidenceId: string;
  projectId: string;
  snapshotId: string;
  sourceRevision: string;
  relativeSourcePath: string;
  dependencyKind: string;
  evidenceKind: string;
  name?: string;
  target?: string;
  operation?: string;
  sourceLocation: { startLine: number; startColumn: number; endLine: number; endColumn: number };
  observation: 'OBSERVED' | 'INFERRED';
  notRuntimeVerified: true;
  detectionReason: string;
  limitations: string[];
}
interface ConfigurationRulesAnalysisResult {
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED' | 'BLOCKED';
  configuration: ConfigurationEvidence[];
  businessRules: BusinessRuleEvidence[];
  runtimeDependencies: RuntimeDependencyEvidence[];
  unsupportedPatterns: string[];
  counts: Record<string, number>;
  analyzedFileCount: number;
  rejectedEntries: Array<{ entryId: string; relativePath: string; reason: string }>;
  diagnostics: string[];
  limitations: string[];
  coverage?: CoverageReport;
}
interface KnowledgeUpdateSummary {
  state:
    | 'CURRENT'
    | 'STALE'
    | 'UPDATING'
    | 'PARTIAL'
    | 'FAILED'
    | 'CANCELLED'
    | 'PERMISSION_DENIED'
    | 'NOT_ANALYZED';
  previousSnapshotId?: string;
  currentSnapshotId?: string;
  acquiredFiles: number;
  reusedFiles: number;
  reparsedFiles: number;
  addedFiles: number;
  changedFiles: number;
  confirmedRemovedFiles: number;
  unknownFiles: number;
  invalidatedFacts: number;
  publishedFiles: number;
  cacheEntries: number;
  cacheLimit: number;
  cacheBytes: number;
  cacheByteLimit: number;
  cachedProjects: number;
  cachedProjectLimit: number;
  queuedRefreshes: number;
  diagnostics: string[];
  limitations: string[];
  changeDetails: Array<{
    relativePath: string;
    classification: string;
    processing: string;
    reason: string;
  }>;
}

const collapsed = ref(false);
const inspectorCollapsed = ref(false);
const metadata = ref<{
  name: string;
  version: string;
  aiEnabled: boolean;
  jiraConnected: boolean;
  coreEngine: {
    state: 'STARTING' | 'READY' | 'FAILED' | 'STOPPED';
    protocolVersion: string;
    engineVersion?: string;
    pid?: number;
    lastError?: string;
  };
} | null>(null);
const workspaceState = ref<WorkspaceState>({
  projects: [],
  activeProjectCount: 0,
  registeredProjectCount: 0,
  readOnly: true,
});
const workspaceName = ref('Local workspace');
const projectName = ref('');
const projectRole = ref<ProjectRole>('OTHER');
const operationMessage = ref('');
const operationError = ref('');
const isConnecting = ref(false);
const desktopAvailable = ref(false);
const showAddProject = ref(false);
const selectedProject = ref<ProjectSession | null>(null);
const selectedObservation = ref<ProjectObservation | null>(null);
const selectedStructure = ref<ProjectStructureSnapshot | null>(null);
const selectedStructureEntryId = ref<string | null>(null);
const structureDepthLimit = ref<4 | 8 | 12>(8);
const expandedStructurePaths = ref(new Set<string>(['']));
const symbolAnalysis = ref<SourceAnalysisResult | null>(null);
const symbolAnalysisAuthorizationId = ref<string | null>(null);
const selectedSymbol = ref<(SymbolEvidence & { relativePath: string }) | null>(null);
const selectedDependency = ref<DependencyRelationship | null>(null);
const selectedApplication = ref<ApplicationEvidenceRow | null>(null);
const selectedDataBoundary = ref<DataBoundaryEvidence | null>(null);
const selectedConfigurationEvidence = ref<
  ConfigurationEvidence | BusinessRuleEvidence | RuntimeDependencyEvidence | null
>(null);
const inspectorGeneration = ref(0);
const structureTab = ref<
  'structure' | 'symbols' | 'dependencies' | 'application' | 'data' | 'configuration'
>('structure');
const symbolSearch = ref('');
const symbolKindFilter = ref<'ALL' | 'FUNCTION' | 'CLASS' | 'METHOD'>('ALL');
const symbolGroupByFile = ref(false);
const symbolGroupPages = ref<Record<string, number>>({});
const isAnalyzingSymbols = ref(false);
const dependencyAnalysis = ref<DependencyAnalysisResult | null>(null);
const crossRepositoryEvidence = ref<CrossRepositoryEvidence[]>([]);
const dependencyAnalysisAuthorizationId = ref<string | null>(null);
const dependencySearch = ref('');
const isAnalyzingDependencies = ref(false);
const applicationAnalysis = ref<ApplicationAnalysisResult | null>(null);
const applicationAnalysisAuthorizationId = ref<string | null>(null);
const applicationSearch = ref('');
const applicationKindFilter = ref('ALL');
const applicationSourceFilter = ref('ALL');
const applicationMethodFilter = ref('ALL');
const applicationSort = ref<'SOURCE' | 'KIND' | 'NAME'>('SOURCE');
const isAnalyzingApplication = ref(false);
const dataBoundariesAnalysis = ref<DataBoundariesAnalysisResult | null>(null);
const dataBoundariesAuthorizationId = ref<string | null>(null);
const dataBoundariesSearch = ref('');
const dataBoundariesKindFilter = ref('ALL');
const isAnalyzingDataBoundaries = ref(false);
const configurationRulesAnalysis = ref<ConfigurationRulesAnalysisResult | null>(null);
const configurationRulesAuthorizationId = ref<string | null>(null);
const configurationRulesSearch = ref('');
const configurationRulesCategory = ref<'ALL' | 'CONFIGURATION' | 'RULES' | 'RUNTIME'>('ALL');
const isAnalyzingConfigurationRules = ref(false);
const knowledgeStatus = ref<KnowledgeUpdateSummary | null>(null);
const knowledgeStatusProjectId = ref<string | null>(null);
const isUpdatingKnowledge = ref(false);
const terminology = TERMINOLOGY;
const isObserving = ref(false);
const activeModuleId = ref('01');
const moduleSearch = ref('');
const expandedGroups = ref(new Set<NavigationGroup>(NAVIGATION_GROUPS));
let lastFocusedElement: HTMLElement | null = null;
const activeProjectCount = computed(() => workspaceState.value.activeProjectCount);
const pageSize = 5;
const evidencePageSize = ref<25 | 50 | 100>(25);
const symbolPage = ref(1);
const dependencyPage = ref(1);
const applicationPage = ref(1);
const dataBoundariesPage = ref(1);
const configurationPage = ref(1);
const currentPage = ref(1);
const projectSearch = ref('');
const projectPageJump = ref(1);
const architectureProjection = ref<ArchitectureProjection | null>(null);
const architectureVisible = ref(false);
const architectureSearch = ref('');
const architectureKindFilter = ref('ALL');
const architectureSelectedNodeId = ref<string | null>(null);
const architectureSelectedEdgeId = ref<string | null>(null);
const architectureMode = ref<'GRAPH' | 'TABLE'>('GRAPH');
const architectureZoom = ref(1);
const architecturePan = ref({ x: 0, y: 0 });
const architectureCanvas = ref<HTMLElement | null>(null);
const architectureLayerFilter = ref<HTMLElement | null>(null);
const architectureUserMoved = ref(false);
const architectureWholeGraphFits = ref(true);
const architectureSelectedArea = ref<string | null>(null);
const architectureExpandedArea = ref<string | null>(null);
let architectureCanvasObserver: ResizeObserver | null = null;
let architectureDrag: { x: number; y: number; panX: number; panY: number } | null = null;
const architectureExpandedNodeId = ref<string | null>(null);
const architectureLoading = ref(false);
const architectureCancelRequested = ref(false);
const architectureLoadStep = ref('');
const selectedArchitectureNode = computed(() =>
  architectureProjection.value?.nodes.find((node) => node.id === architectureSelectedNodeId.value),
);
const selectedArchitectureEdge = computed(() =>
  architectureProjection.value?.edges.find((edge) => edge.id === architectureSelectedEdgeId.value),
);
const architectureTrace = computed(() =>
  architectureProjection.value && architectureSelectedNodeId.value
    ? traceArchitecture(architectureProjection.value, architectureSelectedNodeId.value)
    : null,
);
const architectureTraceIds = computed(
  () =>
    new Set([
      ...(architectureTrace.value?.upstream ?? []),
      ...(architectureTrace.value?.downstream ?? []),
    ]),
);
const architectureProjectType = computed(() => {
  const hasFrontend = Boolean(applicationAnalysis.value?.frontendComponents.length);
  const hasBackend = Boolean(applicationAnalysis.value?.routes.length);
  if (hasFrontend && hasBackend) return 'Mixed frontend/backend static evidence';
  if (hasFrontend) return 'Frontend static evidence (TSX)';
  if (hasBackend) return 'Backend static evidence (routes)';
  return selectedProject.value?.role === 'OTHER'
    ? 'Project type unknown'
    : `${selectedProject.value?.role.replaceAll('_', ' ')} (registered role)`;
});
const activeCoverage = computed<CoverageReport | null>(() => {
  if (structureTab.value === 'symbols') return symbolAnalysis.value?.coverage ?? null;
  if (structureTab.value === 'dependencies') return dependencyAnalysis.value?.coverage ?? null;
  if (structureTab.value === 'application') return applicationAnalysis.value?.coverage ?? null;
  if (structureTab.value === 'data') return dataBoundariesAnalysis.value?.coverage ?? null;
  if (structureTab.value === 'configuration')
    return configurationRulesAnalysis.value?.coverage ?? null;
  return null;
});
const coverageDetailsOpen = ref(false);
const emptySourceScope = computed(
  () =>
    activeCoverage.value?.state === 'COMPLETE_WITHIN_SCOPE' &&
    activeCoverage.value.counts.eligibleSourceFiles === 0,
);
const visibleArchitectureNodes = computed(() => {
  const projection = architectureProjection.value;
  if (!projection) return [];
  const query = architectureSearch.value.trim().toLocaleLowerCase();
  const expanded = architectureExpandedNodeId.value
    ? oneHopNodeIds(projection, architectureExpandedNodeId.value)
    : null;
  return projection.nodes.filter((node) => {
    if (expanded && !expanded.has(node.id)) return false;
    if (architectureKindFilter.value !== 'ALL' && node.layer !== architectureKindFilter.value)
      return false;
    return (
      !query ||
      `${node.layer ?? node.kind} ${node.label} ${(node.files ?? []).join(' ')}`
        .toLocaleLowerCase()
        .includes(query)
    );
  });
});
const visibleArchitectureEdges = computed(() => {
  const ids = new Set(visibleArchitectureNodes.value.map((node) => node.id));
  return (architectureProjection.value?.edges ?? []).filter(
    (edge) => ids.has(edge.source) && ids.has(edge.target),
  );
});
const architectureLayout = computed(() =>
  layoutModules(visibleArchitectureNodes.value, visibleArchitectureEdges.value),
);
const architectureLayoutNodes = computed(() => architectureLayout.value.placed);
const architectureStageWidth = computed(() => architectureLayout.value.width);
const architectureStageHeight = computed(() => architectureLayout.value.height);
const architectureLayerHeadings = computed(() =>
  architectureLayout.value.layers.map((layer, index) => ({
    layer,
    x: 28 + index * (NODE_WIDTH + 42),
  })),
);
const architectureAreas = computed(() =>
  architectureProjection.value
    ? summarizeArchitectureAreas(
        architectureProjection.value,
        new Set(visibleArchitectureNodes.value.map((node) => node.id)),
      )
    : [],
);
const architectureOverviewConnections = computed(() => {
  const projection = architectureProjection.value;
  if (!projection) return [];
  const byId = new Map(projection.nodes.map((node) => [node.id, node]));
  return projection.edges.slice(0, 4).flatMap((edge) => {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    return source && target ? [`${source.label} → ${target.label}`] : [];
  });
});
const architectureAvailableLayers = computed(() => [
  ...new Set((architectureProjection.value?.nodes ?? []).map((node) => node.layer ?? 'Other')),
]);
function fitArchitecture(mode: 'readable' | 'overview' = 'readable'): void {
  const canvas = architectureCanvas.value;
  if (!canvas) return;
  const fitted = fitGraph(
    canvas.clientWidth,
    canvas.clientHeight,
    architectureStageWidth.value,
    architectureStageHeight.value,
    mode,
  );
  architectureZoom.value = fitted.zoom;
  architecturePan.value = fitted.pan;
  architectureWholeGraphFits.value = fitted.fullyFits;
  architectureUserMoved.value = false;
}
watch([architectureCanvas, architectureStageWidth, architectureStageHeight], async () => {
  await nextTick();
  if (!architectureUserMoved.value) fitArchitecture();
});
watch(architectureCanvas, (canvas) => {
  architectureCanvasObserver?.disconnect();
  architectureCanvasObserver = canvas
    ? new ResizeObserver(() => {
        if (!architectureUserMoved.value) fitArchitecture();
      })
    : null;
  if (canvas) architectureCanvasObserver?.observe(canvas);
});
onMounted(() => document.addEventListener('click', handleArchitectureLayerFilterOutside));
onUnmounted(() => {
  architectureCanvasObserver?.disconnect();
  document.removeEventListener('click', handleArchitectureLayerFilterOutside);
});
const projectPage = computed(() =>
  paginateProjects(workspaceState.value.projects, projectSearch.value, currentPage.value, pageSize),
);
const totalPages = computed(() => projectPage.value.totalPages);
watch(projectSearch, () => {
  currentPage.value = 1;
  projectPageJump.value = 1;
});
watch(totalPages, (count) => {
  if (currentPage.value > count) currentPage.value = count;
});
const applicationRows = computed(() => {
  const result = applicationAnalysis.value;
  if (!result) return [];
  return [
    ...result.routes,
    ...result.middleware,
    ...result.controllers,
    ...result.services,
    ...result.frontendComponents,
    ...result.applications,
    ...result.routers,
    ...result.mounts,
  ].map((row, index) => ({
    ...row,
    kind: applicationKindLabel(row.evidenceKind),
    id: `${row.relativeSourcePath}:${row.sourceLocation.startOffset}:${row.kind}:${index}`,
  }));
});
const visibleApplicationRows = computed(() => {
  const query = applicationSearch.value.trim().toLocaleLowerCase();
  return applicationRows.value
    .filter(
      (row) =>
        (applicationKindFilter.value === 'ALL' ||
          row.evidenceKind === applicationKindFilter.value) &&
        (applicationSourceFilter.value === 'ALL' ||
          row.relativeSourcePath === applicationSourceFilter.value) &&
        (applicationMethodFilter.value === 'ALL' || row.method === applicationMethodFilter.value) &&
        (!query ||
          `${row.kind} ${row.name ?? ''} ${row.method ?? ''} ${row.relativeSourcePath} ${row.declaredPath ?? ''} ${row.composedPath ?? ''} ${row.mountPath ?? ''} ${row.routePath ?? ''} ${row.handler ?? ''} ${row.target ?? ''}`
            .toLocaleLowerCase()
            .includes(query)),
    )
    .sort((left, right) => {
      const leftValue =
        applicationSort.value === 'KIND'
          ? left.kind
          : applicationSort.value === 'NAME'
            ? applicationName(left)
            : left.relativeSourcePath;
      const rightValue =
        applicationSort.value === 'KIND'
          ? right.kind
          : applicationSort.value === 'NAME'
            ? applicationName(right)
            : right.relativeSourcePath;
      return leftValue.localeCompare(rightValue) || left.id.localeCompare(right.id);
    });
});
const applicationKindLabels: Record<string, string> = {
  ROUTE: 'API Route',
  MIDDLEWARE: 'Middleware',
  CONTROLLER: 'Controller',
  SERVICE: 'Service',
  FRONTEND_COMPONENT: 'Frontend Component',
  APPLICATION: 'Application',
  ROUTER: 'Router',
  MOUNT: 'Router Mount',
};
const dataBoundaryKindLabels: Record<string, string> = {
  DATABASE_LIBRARY: 'Database library reference',
  DATABASE_SCHEMA: 'Database schema',
  DATABASE_MODEL: 'Database model',
  DATABASE_RELATIONSHIP: 'Database relationship',
  DATABASE_OPERATION: 'Data-access operation',
  AUTHENTICATION_LIBRARY: 'Authentication library reference',
  AUTHENTICATION: 'Authentication',
  AUTHORIZATION: 'Authorization',
  JOB: 'Job',
  ASYNC_FUNCTION: 'Async function',
  AWAIT_EXPRESSION: 'Await expression',
  EVENT_REGISTRATION: 'Event registration',
  EVENT_EMISSION: 'Event emission',
  EVENT_HANDLER: 'Event handler',
  EXTERNAL_INTEGRATION: 'External integration',
  EXTERNAL_INTEGRATION_LIBRARY: 'External integration library reference',
};
function dataBoundaryKindLabel(kind: string): string {
  return dataBoundaryKindLabels[kind] ?? `Unknown evidence kind (${kind || 'missing'})`;
}
function applicationKindLabel(evidenceKind: string): string {
  return (
    applicationKindLabels[evidenceKind] ?? `Unknown evidence kind (${evidenceKind || 'missing'})`
  );
}
function applicationName(row: ApplicationEvidenceRow): string {
  return (
    row.handler ??
    row.name ??
    row.target ??
    (row.evidenceKind === 'MOUNT' ? 'Router mount' : 'Not established')
  );
}
function applicationMethod(row: ApplicationEvidenceRow): string {
  return row.method ?? '—';
}
function applicationRoute(row: ApplicationEvidenceRow): string {
  if (row.composedPath) return row.composedPath;
  if (row.declaredPath)
    return row.resolutionStatus === 'UNRESOLVED'
      ? `${row.declaredPath} · unresolved composition`
      : row.declaredPath;
  return row.mountPath ?? row.routePath ?? '—';
}
function dataBoundaryDetectionExplanation(reason: string): string {
  const explanations: Record<string, string> = {
    'supported-database-library-import': 'A supported database library import was observed.',
    'mongoose-schema-declaration': 'A Mongoose schema declaration was observed.',
    'mongoose-model-declaration': 'A Mongoose model declaration was observed.',
    'mongoose-schema-ref-metadata':
      'A declared Mongoose reference target was observed; database integrity is not verified.',
    'mongoose-model-operation': 'A supported operation was called on a recognized Mongoose model.',
    'async-function-declaration':
      'An async function declaration was observed; background execution is not established.',
    'await-expression':
      'An await expression was observed; scheduling and completion are not established.',
    'timer-or-microtask-registration': 'A timer or microtask registration was observed.',
  };
  return explanations[reason] ?? `DevAtlas recorded the supported evidence reason ${reason}.`;
}
function dataBoundaryDisplayName(item: DataBoundaryEvidence): string {
  if (item.evidenceKind === 'DATABASE_RELATIONSHIP') {
    const source = item.sourceModel ?? item.schemaName ?? 'Unknown schema';
    const field = item.fieldPath ?? 'Unknown field';
    return `${source}.${field} → ${item.target ?? 'Unresolved target'}`;
  }
  return item.operation ?? item.name ?? item.target ?? '—';
}
function configurationEvidenceLabel(
  item: ConfigurationEvidence | BusinessRuleEvidence | RuntimeDependencyEvidence,
): string {
  if ('referenceKind' in item) return item.name;
  if ('ruleKind' in item) return ruleKindLabel(item.ruleKind);
  return runtimeDependencyLabel(item.dependencyKind);
}
function ruleKindLabel(kind: string): string {
  const labels: Record<string, string> = {
    CONDITIONAL_COMPARISON: 'Conditional comparison',
    VALIDATION_CHECK: 'Validation check',
    GUARD_CLAUSE: 'Guard clause',
    CONDITIONAL_EXCEPTION: 'Conditional exception',
    EARLY_RETURN: 'Conditional early return',
    VALIDATION_LIBRARY: 'Validation library check',
  };
  return labels[kind] ?? 'Business-rule candidate';
}
function runtimeDependencyLabel(kind: string): string {
  const labels: Record<string, string> = {
    ENVIRONMENT_CONFIGURATION: 'Environment configuration',
    DATABASE_OPERATION: 'Database operation',
    EXTERNAL_HTTP: 'External HTTP dependency',
    EVENT_REGISTRATION: 'Event registration',
    BACKGROUND_JOB: 'Background job',
  };
  return labels[kind] ?? 'Runtime dependency';
}
function configurationEvidenceObservation(
  item: ConfigurationEvidence | BusinessRuleEvidence | RuntimeDependencyEvidence,
): string {
  if ('notRuntimeVerified' in item) return 'Not runtime verified';
  if ('classification' in item) return item.classification || 'Not established';
  return item.observation || 'Not established';
}
function configurationEvidenceCategory(
  item: ConfigurationEvidence | BusinessRuleEvidence | RuntimeDependencyEvidence,
): string {
  if ('referenceKind' in item) return 'Configuration and environment';
  if ('ruleKind' in item) return 'Business-rule candidate';
  return 'Runtime dependency placeholder';
}
function observationLabel(observation: 'OBSERVED' | 'INFERRED'): string {
  return observation === 'OBSERVED' ? 'Detected in source' : 'Inferred from code patterns';
}
function applicationDetectionExplanation(reason: string): string {
  const explanations: Record<string, string> = {
    'tsx-function-with-jsx':
      'An uppercase function containing JSX syntax was detected as a frontend component candidate.',
    'tsx-class-with-jsx':
      'A class containing JSX syntax was detected as a frontend component candidate.',
    'controller-name-heuristic':
      'A declaration ending in Controller was classified as an inferred controller candidate.',
    'service-name-heuristic':
      'A declaration ending in Service was classified as an inferred service candidate.',
    'express-literal-route-registration':
      'A recognized Express app or router registered a literal HTTP method and path.',
    'express-router-mount': 'A recognized Express container mounted a router at a literal prefix.',
    'express-route-middleware-argument':
      'A function reference appeared as middleware in a route registration.',
    'express-application-middleware-registration':
      'A function reference appeared in application-level middleware registration.',
    'express-inline-middleware':
      'An inline function appeared in application-level middleware registration.',
    'express-error-middleware-candidate':
      'An inline four-parameter function was detected as an error-middleware candidate.',
  };
  return explanations[reason] ?? `DevAtlas recorded the supported evidence reason ${reason}.`;
}
const visibleProjects = computed(() => projectPage.value.items);
const showingStart = computed(() => projectPage.value.start);
const showingEnd = computed(() => projectPage.value.end);
const requiredBridgeMethods = [
  'getMetadata',
  'selectFolder',
  'listWorkspace',
  'disconnectProject',
  'reconnectProject',
  'observeProject',
  'discoverStructure',
  'getCoreStatus',
  'updateKnowledge',
  'getKnowledgeStatus',
] as const;
const groupIcons: Record<NavigationGroup, string> = {
  Workspace: '⌂',
  Intelligence: '✦',
  'Developer Tools': '⌘',
  'Planning & Verification': '✓',
  Knowledge: '▤',
  'AI Engineering': '◎',
  Administration: '⚙',
};
const activeModule = computed<ModuleRegistryEntry | undefined>(() =>
  MODULE_REGISTRY.find((module) => module.id === activeModuleId.value),
);
const navigationGroups = computed(() => {
  const matches = searchModules(moduleSearch.value);
  return NAVIGATION_GROUPS.map((label) => ({
    label,
    icon: groupIcons[label],
    modules: matches.filter((module) => module.group === label),
  })).filter((group) => !moduleSearch.value.trim() || group.modules.length > 0);
});
const visibleStructureEntries = computed(() => {
  const entries = selectedStructure.value?.entries ?? [];
  return entries.filter((entry) => {
    if (!entry.relativePath) return true;
    const parts = entry.relativePath.split('/');
    let parent = '';
    for (let index = 0; index < parts.length - 1; index += 1) {
      parent = parent ? `${parent}/${parts[index]}` : parts[index];
      if (!expandedStructurePaths.value.has(parent)) return false;
    }
    return true;
  });
});
const structureFileCount = computed(
  () => selectedStructure.value?.entries.filter((entry) => entry.kind === 'FILE').length ?? 0,
);
const structureDirectoryCount = computed(
  () =>
    selectedStructure.value?.entries.filter(
      (entry) => entry.kind === 'DIRECTORY' && entry.relativePath !== '',
    ).length ?? 0,
);
const structureEntryCount = computed(
  () => selectedStructure.value?.entries.filter((entry) => entry.relativePath !== '').length ?? 0,
);
const selectedStructureEntry = computed(
  () =>
    selectedStructure.value?.entries.find(
      (entry) => entry.entryId === selectedStructureEntryId.value,
    ) ?? null,
);
const visibleSymbols = computed(() => {
  const query = symbolSearch.value.trim().toLocaleLowerCase();
  return (symbolAnalysis.value?.files ?? [])
    .flatMap((file) =>
      file.parser.symbols.map((symbol) => ({ ...symbol, relativePath: file.relativePath })),
    )
    .filter(
      (symbol) =>
        (symbolKindFilter.value === 'ALL' || symbol.kind === symbolKindFilter.value) &&
        (!query || `${symbol.name} ${symbol.relativePath}`.toLocaleLowerCase().includes(query)),
    );
});
const symbolGroups = computed(() => {
  const groups = new Map<string, Array<SymbolEvidence & { relativePath: string }>>();
  for (const symbol of visibleSymbols.value) {
    const current = groups.get(symbol.relativePath) ?? [];
    current.push(symbol);
    groups.set(symbol.relativePath, current);
  }
  return [...groups.entries()].map(([path, symbols]) => ({ path, symbols }));
});
const visibleDependencies = computed(() => {
  const query = dependencySearch.value.trim().toLocaleLowerCase();
  return (dependencyAnalysis.value?.relationships ?? []).filter((relationship) =>
    !query
      ? true
      : `${relationship.relativeSourcePath} ${relationship.dependencyTarget} ${relationship.relationshipType}`
          .toLocaleLowerCase()
          .includes(query),
  );
});
const visibleDataBoundaries = computed(() => {
  const query = dataBoundariesSearch.value.trim().toLocaleLowerCase();
  return (dataBoundariesAnalysis.value?.evidence ?? []).filter((item) => {
    const categoryMatches =
      dataBoundariesKindFilter.value === 'ALL' ||
      item.evidenceKind === dataBoundariesKindFilter.value;
    const text =
      `${dataBoundaryKindLabel(item.evidenceKind)} ${item.name ?? ''} ${item.target ?? ''} ${item.operation ?? ''} ${item.relativeSourcePath}`.toLocaleLowerCase();
    return categoryMatches && (!query || text.includes(query));
  });
});
const configurationRows = computed(() => {
  const result = configurationRulesAnalysis.value;
  if (!result) return [];
  return [
    ...result.configuration.map((item) => ({
      ...item,
      category: 'CONFIGURATION' as const,
      label: item.name,
    })),
    ...result.businessRules.map((item) => ({
      ...item,
      category: 'RULES' as const,
      label: ruleKindLabel(item.ruleKind),
    })),
    ...result.runtimeDependencies.map((item) => ({
      ...item,
      category: 'RUNTIME' as const,
      label: runtimeDependencyLabel(item.dependencyKind),
    })),
  ];
});
const visibleConfigurationRows = computed(() => {
  const query = configurationRulesSearch.value.trim().toLocaleLowerCase();
  return configurationRows.value.filter((row) => {
    const categoryMatches =
      configurationRulesCategory.value === 'ALL' ||
      row.category === configurationRulesCategory.value;
    const text =
      `${row.label} ${row.relativeSourcePath} ${'name' in row ? row.name : ''} ${'explanation' in row ? row.explanation : ''}`.toLocaleLowerCase();
    return categoryMatches && (!query || text.includes(query));
  });
});
function pageItems<T>(items: T[], page: number): T[] {
  const size = evidencePageSize.value;
  const safePage = Math.max(1, Math.min(page, Math.max(1, Math.ceil(items.length / size))));
  const start = (safePage - 1) * size;
  return items.slice(start, start + size);
}
const pagedSymbols = computed(() => pageItems(visibleSymbols.value, symbolPage.value));
const pagedDependencies = computed(() =>
  pageItems(visibleDependencies.value, dependencyPage.value),
);
const pagedApplicationRows = computed(() =>
  pageItems(visibleApplicationRows.value, applicationPage.value),
);
const pagedDataBoundaries = computed(() =>
  pageItems(visibleDataBoundaries.value, dataBoundariesPage.value),
);
function totalEvidencePages(count: number): number {
  return Math.max(1, Math.ceil(count / evidencePageSize.value));
}
function evidenceRangeLabel(matchingCount: number, page: number): string {
  if (!matchingCount) return 'Showing 0 of 0';
  const safePage = Math.min(Math.max(1, page), totalEvidencePages(matchingCount));
  const start = (safePage - 1) * evidencePageSize.value + 1;
  const end = Math.min(safePage * evidencePageSize.value, matchingCount);
  return `Showing ${start}–${end} of ${matchingCount}`;
}
function resetEvidenceScroll(): void {
  void nextTick(() => {
    document.querySelectorAll<HTMLElement>('.symbol-list').forEach((element) => {
      element.scrollTop = 0;
    });
  });
}
function groupPage(path: string): number {
  return symbolGroupPages.value[path] ?? 1;
}
function selectGroupPage(path: string, page: number, count: number): void {
  symbolGroupPages.value = {
    ...symbolGroupPages.value,
    [path]: Math.max(1, Math.min(page, totalEvidencePages(count))),
  };
  resetEvidenceScroll();
}
function selectEvidencePage(
  kind: 'symbols' | 'dependencies' | 'application' | 'data' | 'configuration',
  page: number,
): void {
  const count =
    kind === 'symbols'
      ? visibleSymbols.value.length
      : kind === 'dependencies'
        ? visibleDependencies.value.length
        : kind === 'application'
          ? visibleApplicationRows.value.length
          : kind === 'data'
            ? visibleDataBoundaries.value.length
            : visibleConfigurationRows.value.length;
  const next = Math.max(1, Math.min(page, totalEvidencePages(count)));
  if (kind === 'symbols') symbolPage.value = next;
  else if (kind === 'dependencies') dependencyPage.value = next;
  else if (kind === 'application') applicationPage.value = next;
  else if (kind === 'data') dataBoundariesPage.value = next;
  else configurationPage.value = next;
  resetEvidenceScroll();
}
watch(
  [
    symbolSearch,
    symbolKindFilter,
    symbolGroupByFile,
    dependencySearch,
    applicationSearch,
    applicationKindFilter,
    applicationSourceFilter,
    applicationMethodFilter,
    applicationSort,
    dataBoundariesSearch,
    dataBoundariesKindFilter,
    configurationRulesSearch,
    configurationRulesCategory,
    evidencePageSize,
  ],
  () => {
    symbolPage.value = 1;
    dependencyPage.value = 1;
    applicationPage.value = 1;
    dataBoundariesPage.value = 1;
    configurationPage.value = 1;
    symbolGroupPages.value = {};
    resetEvidenceScroll();
  },
);
const symbolCounts = computed(() => {
  const symbols = (symbolAnalysis.value?.files ?? []).flatMap((file) => file.parser.symbols);
  return {
    functions: symbols.filter((symbol) => symbol.kind === 'FUNCTION').length,
    classes: symbols.filter((symbol) => symbol.kind === 'CLASS').length,
    methods: symbols.filter((symbol) => symbol.kind === 'METHOD').length,
    total: symbols.length,
  };
});
function symbolExplanation(symbol: SymbolEvidence): string {
  const facts = symbol.syntaxFacts;
  if (!facts) return 'Purpose not established by syntax analysis.';
  const modifier = facts.explicitModifiers?.includes('export') ? 'exported ' : '';
  const kind = symbol.kind.toLocaleLowerCase();
  if (symbol.kind === 'CLASS') {
    const count = facts.classMemberCount ?? 0;
    return `The ${modifier}class ${symbol.name} has ${count} class member${count === 1 ? '' : 's'}.`;
  }
  const subject = `The ${modifier}${kind} ${symbol.name}`;
  const owner = facts.enclosingClass ? ` belongs to the ${facts.enclosingClass} class.` : '.';
  const parameters =
    facts.parameterCount === undefined
      ? ''
      : ` It accepts ${facts.parameterCount} parameter${facts.parameterCount === 1 ? '' : 's'}.`;
  if (facts.emptyBody === true) return `${subject}${owner}${parameters} It has an empty body.`;
  if (facts.returnCategories?.length) {
    const labels = facts.returnCategories.map((category) => category.replaceAll('-', ' '));
    return `${subject}${owner}${parameters} It contains return syntax categorized as ${labels.join(' and ')}.`;
  }
  if (facts.hasBody === false) return `${subject}${owner}${parameters} Its body is not available.`;
  return `${subject}${owner}${parameters} Purpose not established by syntax analysis.`;
}
onMounted(async () => {
  const bridge = getDesktopBridge();
  if (!bridge) {
    operationError.value =
      'Desktop bridge unavailable. Launch `pnpm dev:desktop`; browser preview cannot open local folders.';
    return;
  }
  desktopAvailable.value = true;
  metadata.value = await bridge.getMetadata();
  await refreshWorkspace();
});

function getDesktopBridge(): Window['devatlas'] | undefined {
  const bridge = window.devatlas;
  if (!bridge) return undefined;
  return requiredBridgeMethods.every((method) => typeof bridge[method] === 'function')
    ? bridge
    : undefined;
}

function sanitizedFailureCode(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const match = message.match(/\b[A-Z][A-Z0-9_]{2,63}\b/);
  return match?.[0] ?? 'UNKNOWN_ERROR';
}

function clearInspectorSelection(): void {
  selectedStructureEntryId.value = null;
  selectedSymbol.value = null;
  selectedDependency.value = null;
  selectedApplication.value = null;
  selectedDataBoundary.value = null;
  selectedConfigurationEvidence.value = null;
}

function resetAnalysisFilters(): void {
  symbolSearch.value = '';
  symbolKindFilter.value = 'ALL';
  symbolGroupByFile.value = false;
  symbolGroupPages.value = {};
  dependencySearch.value = '';
  applicationSearch.value = '';
  applicationKindFilter.value = 'ALL';
  applicationSourceFilter.value = 'ALL';
  applicationMethodFilter.value = 'ALL';
  applicationSort.value = 'SOURCE';
  dataBoundariesSearch.value = '';
  dataBoundariesKindFilter.value = 'ALL';
  configurationRulesSearch.value = '';
  configurationRulesCategory.value = 'ALL';
  symbolPage.value = 1;
  dependencyPage.value = 1;
  applicationPage.value = 1;
  dataBoundariesPage.value = 1;
  configurationPage.value = 1;
  resetEvidenceScroll();
}

function invalidateInspectorContext(): number {
  inspectorGeneration.value += 1;
  clearInspectorSelection();
  return inspectorGeneration.value;
}

function setStructureTab(tab: typeof structureTab.value): void {
  if (structureTab.value !== tab) invalidateInspectorContext();
  structureTab.value = tab;
  coverageDetailsOpen.value = false;
}

function evidenceMatchesCurrentContext(
  evidence: {
    id: string;
    projectId: string;
    snapshotId: string;
    sourceRevision?: string;
  },
  kind: InspectorAnalysisKind,
): boolean {
  const project = selectedProject.value;
  const snapshot = selectedStructure.value;
  return Boolean(
    project &&
    snapshot &&
    isInspectorEvidenceCompatible(
      evidence,
      {
        projectId: project.projectId,
        snapshotId: snapshot.snapshotId,
        analysisKind: kind,
      },
      kind,
    ),
  );
}

async function refreshWorkspace(): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge) return;
  try {
    applyWorkspaceState((await bridge.listWorkspace()) as WorkspaceState);
  } catch {
    operationError.value = 'The workspace session could not be read.';
  }
}

async function refreshKnowledge(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge || isUpdatingKnowledge.value || project.sessionState !== 'ACTIVE') return;
  const generation = invalidateInspectorContext();
  isUpdatingKnowledge.value = true;
  operationMessage.value = `Refreshing bounded knowledge for ${project.name}…`;
  operationError.value = '';
  try {
    const result = (await bridge.updateKnowledge({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
      grantId: project.grantId,
    })) as KnowledgeUpdateSummary;
    if (generation !== inspectorGeneration.value) return;
    knowledgeStatus.value = result;
    knowledgeStatusProjectId.value = project.projectId;
    if (result.state === 'CURRENT') {
      operationMessage.value = `${project.name} knowledge is current: ${result.reusedFiles} reused, ${result.reparsedFiles} reparsed, ${result.confirmedRemovedFiles} removed.`;
      selectedStructure.value = null;
      await discoverStructure(project, false);
    } else {
      operationMessage.value = `${project.name} knowledge update ${result.state.toLocaleLowerCase()}.`;
    }
  } catch (error) {
    operationError.value = `Knowledge update failed (${sanitizedFailureCode(error)}).`;
  } finally {
    isUpdatingKnowledge.value = false;
  }
}

function applyWorkspaceState(state: WorkspaceState, navigateToLastPage = false): void {
  workspaceState.value = state;
  if (
    selectedStructure.value &&
    !state.projects.some(
      (project) =>
        project.projectId === selectedProject.value?.projectId && project.sessionState === 'ACTIVE',
    )
  ) {
    invalidateInspectorContext();
    selectedStructure.value = null;
    applicationAnalysis.value = null;
    applicationAnalysisAuthorizationId.value = null;
    dataBoundariesAnalysis.value = null;
    dataBoundariesAuthorizationId.value = null;
    configurationRulesAnalysis.value = null;
    configurationRulesAuthorizationId.value = null;
    architectureVisible.value = false;
    architectureProjection.value = null;
  }
  if (navigateToLastPage) currentPage.value = totalPages.value;
  else currentPage.value = Math.min(currentPage.value, totalPages.value);
}

function changePage(page: number): void {
  currentPage.value = Math.max(1, Math.min(page, totalPages.value));
  projectPageJump.value = currentPage.value;
}

function toggleGroup(group: NavigationGroup): void {
  const next = new Set(expandedGroups.value);
  if (next.has(group)) next.delete(group);
  else next.add(group);
  expandedGroups.value = next;
}

function selectModule(moduleId: string): void {
  activeModuleId.value = moduleId;
}

function returnToWorkspace(): void {
  activeModuleId.value = '01';
}

async function connectProject(): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge || isConnecting.value) return;
  isConnecting.value = true;
  operationMessage.value = '';
  operationError.value = '';
  try {
    const result = (await bridge.selectFolder({
      ...(workspaceState.value.registeredProjectCount === 0
        ? { workspaceName: workspaceName.value }
        : {}),
      ...(projectName.value.trim() ? { projectName: projectName.value.trim() } : {}),
      role: projectRole.value,
    })) as {
      status?: string;
      code?: string;
      state?: WorkspaceState;
      project?: ProjectSession;
    };
    if (result.status === 'CANCELLED') operationMessage.value = 'Folder selection cancelled.';
    else if (result.status === 'DUPLICATE')
      operationError.value = `${result.project?.name ?? 'That project'} is already connected to this workspace.`;
    else if (result.status === 'RECONNECT_REQUIRED')
      operationError.value = `${result.project?.name ?? 'That project'} was disconnected. Use Reconnect to authorize its folder again.`;
    else if (result.status === 'ERROR' && result.code === 'WORKSPACE_NAME_MISMATCH')
      operationError.value = `This session uses workspace "${workspaceState.value.workspace?.name ?? 'Local workspace'}". New projects are added to that workspace automatically.`;
    else if (result.status === 'ERROR' && result.code === 'RECONNECT_ROOT_MISMATCH')
      operationError.value = 'Select the original project folder to reconnect this project.';
    else if (result.status === 'ERROR')
      operationError.value = `Folder selection failed: ${result.code ?? 'unknown error'}.`;
    else if ((result.status === 'REGISTERED' || result.status === 'RECONNECTED') && result.state) {
      applyWorkspaceState(result.state, result.status === 'REGISTERED');
      projectName.value = '';
      closeAddProject();
      operationMessage.value =
        result.status === 'RECONNECTED'
          ? 'Project reconnected with a new read-only grant for this desktop session.'
          : 'Project connected for this desktop session only.';
    } else operationError.value = 'The desktop returned an invalid workspace response.';
  } catch {
    operationError.value = 'The folder could not be connected.';
  } finally {
    isConnecting.value = false;
  }
}

function beginAddProject(): void {
  lastFocusedElement =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  operationMessage.value = '';
  operationError.value = '';
  projectName.value = '';
  projectRole.value = 'OTHER';
  showAddProject.value = true;
  void nextTick(() => document.querySelector<HTMLElement>('.amber-dialog input')?.focus());
}

function closeAddProject(): void {
  showAddProject.value = false;
  void nextTick(() => lastFocusedElement?.focus());
}

function trapDialogFocus(event: KeyboardEvent): void {
  if (event.key !== 'Tab' || !showAddProject.value) return;
  const dialog = document.querySelector<HTMLElement>('[data-add-project-dialog]');
  if (!dialog) return;
  const focusable = [
    ...dialog.querySelectorAll<HTMLElement>('button, input, [role="listbox"]'),
  ].filter((element) => !element.hasAttribute('disabled'));
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

async function observeProject(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge || project.sessionState !== 'ACTIVE' || isObserving.value) return;
  const requestGeneration = invalidateInspectorContext();
  resetAnalysisFilters();
  selectedProject.value = project;
  knowledgeStatus.value = null;
  knowledgeStatusProjectId.value = null;
  crossRepositoryEvidence.value = [];
  selectedObservation.value = null;
  selectedStructure.value = null;
  architectureVisible.value = false;
  architectureProjection.value = null;
  architectureSelectedNodeId.value = null;
  selectedStructureEntryId.value = null;
  selectedSymbol.value = null;
  selectedDependency.value = null;
  selectedApplication.value = null;
  selectedDataBoundary.value = null;
  applicationAnalysis.value = null;
  applicationAnalysisAuthorizationId.value = null;
  dataBoundariesAnalysis.value = null;
  dataBoundariesAuthorizationId.value = null;
  configurationRulesAnalysis.value = null;
  configurationRulesAuthorizationId.value = null;
  isObserving.value = true;
  operationMessage.value = '';
  operationError.value = '';
  try {
    const result = (await bridge.observeProject({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
      grantId: project.grantId,
      maxDepth: structureDepthLimit.value,
    })) as ProjectObservation;
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    selectedObservation.value = result;
    if (result.status === 'FAILED')
      operationError.value = `Observation failed: ${result.errors[0] ?? 'unknown error'}.`;
    else if (result.status === 'PARTIAL')
      operationMessage.value =
        'Observation reached a configured resource limit; results are partial.';
    else if (result.status === 'COMPLETED')
      operationMessage.value = `${project.name} observed using read-only bounded access.`;
  } catch (error) {
    operationError.value = `Observation failed (${sanitizedFailureCode(error)}). Check the project authorization and try again.`;
  } finally {
    isObserving.value = false;
  }
}

async function discoverStructure(project: ProjectSession, resetTree = true): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge || project.sessionState !== 'ACTIVE' || isObserving.value) return;
  const requestGeneration = invalidateInspectorContext();
  resetAnalysisFilters();
  selectedProject.value = project;
  if (knowledgeStatusProjectId.value !== project.projectId) {
    knowledgeStatus.value = null;
    knowledgeStatusProjectId.value = null;
  }
  selectedObservation.value = null;
  selectedStructure.value = null;
  architectureVisible.value = false;
  architectureProjection.value = null;
  architectureSelectedNodeId.value = null;
  isObserving.value = true;
  structureTab.value = 'structure';
  selectedSymbol.value = null;
  selectedDependency.value = null;
  dependencyAnalysis.value = null;
  crossRepositoryEvidence.value = [];
  dependencyAnalysisAuthorizationId.value = null;
  applicationAnalysis.value = null;
  applicationAnalysisAuthorizationId.value = null;
  dataBoundariesAnalysis.value = null;
  dataBoundariesAuthorizationId.value = null;
  configurationRulesAnalysis.value = null;
  configurationRulesAuthorizationId.value = null;
  operationMessage.value = '';
  operationError.value = '';
  try {
    const result = (await bridge.discoverStructure({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
      grantId: project.grantId,
      maxDepth: structureDepthLimit.value,
    })) as ProjectStructureSnapshot;
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    selectedStructure.value = result;
    symbolAnalysis.value = null;
    symbolAnalysisAuthorizationId.value = null;
    selectedSymbol.value = null;
    dependencyAnalysis.value = null;
    dependencyAnalysisAuthorizationId.value = null;
    selectedDependency.value = null;
    selectedApplication.value = null;
    if (resetTree) {
      const firstLevelDirectories = result.entries
        .filter((entry) => entry.kind === 'DIRECTORY' && !entry.relativePath.includes('/'))
        .map((entry) => entry.relativePath);
      expandedStructurePaths.value = new Set(['', ...firstLevelDirectories]);
      selectedStructureEntryId.value = null;
    } else {
      const directories = new Set(
        result.entries
          .filter((entry) => entry.kind === 'DIRECTORY')
          .map((entry) => entry.relativePath),
      );
      expandedStructurePaths.value = new Set(
        [...expandedStructurePaths.value].filter((path) => directories.has(path)),
      );
      if (!result.entries.some((entry) => entry.entryId === selectedStructureEntryId.value))
        selectedStructureEntryId.value = null;
    }
    if (result.status === 'COMPLETED')
      operationMessage.value = `${project.name} structure discovered using metadata-only access.`;
    else if (result.status === 'PARTIAL')
      operationMessage.value =
        'Structure discovery reached a configured limit; results are partial.';
    else if (result.status === 'FAILED')
      operationError.value = `Structure discovery failed: ${result.errors[0] ?? 'unknown error'}.`;
  } catch (error) {
    operationError.value = `Structure discovery failed (${sanitizedFailureCode(error)}). Check the project authorization and try again.`;
  } finally {
    isObserving.value = false;
  }
}

async function analyzeSymbols(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (
    !bridge ||
    typeof bridge.authorizeSourceAnalysis !== 'function' ||
    typeof bridge.analyzeSymbols !== 'function' ||
    project.sessionState !== 'ACTIVE' ||
    isAnalyzingSymbols.value
  ) {
    operationMessage.value = 'Symbol analysis is unavailable in this desktop build.';
    return;
  }
  const requestGeneration = invalidateInspectorContext();
  resetAnalysisFilters();
  isAnalyzingSymbols.value = true;
  operationError.value = '';
  operationMessage.value = 'Requesting explicit source-analysis authorization…';
  try {
    const authorized = (await bridge.authorizeSourceAnalysis({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
      grantId: project.grantId,
    })) as {
      status: string;
      authorization?: {
        authorizationId: string;
        entryIds: string[];
        snapshot: ProjectStructureSnapshot;
      };
      errors?: string[];
    };
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    if (authorized.status !== 'AUTHORIZED' || !authorized.authorization) {
      symbolAnalysis.value = {
        status: authorized.status === 'CANCELLED' ? 'CANCELLED' : 'BLOCKED',
        files: [],
        diagnostics: authorized.errors ?? ['SOURCE_ANALYSIS_UNAVAILABLE'],
        limitations: [
          'Source analysis requires explicit authorization and a validated structure snapshot.',
        ],
      };
      operationMessage.value = 'Symbol analysis is unavailable for this project.';
      return;
    }
    symbolAnalysisAuthorizationId.value = authorized.authorization.authorizationId;
    // SourceAnalysisService returns its validated snapshot alongside the authorization.
    selectedStructure.value = authorized.snapshot;
    structureTab.value = 'symbols';
    const result = (await bridge.analyzeSymbols({
      authorizationId: authorized.authorization.authorizationId,
      entryIds: authorized.authorization.entryIds,
    })) as SourceAnalysisResult;
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    symbolAnalysis.value = result;
    structureTab.value = 'symbols';
    operationMessage.value =
      result.status === 'COMPLETED'
        ? `${project.name} symbols analyzed with bounded read-only access.`
        : `Symbol analysis ${result.status.toLocaleLowerCase()}.`;
  } catch (error) {
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    symbolAnalysis.value = {
      status: 'FAILED',
      files: [],
      diagnostics: [sanitizedFailureCode(error)],
      limitations: [],
    };
    operationError.value = `Symbol analysis failed (${sanitizedFailureCode(error)}).`;
  } finally {
    isAnalyzingSymbols.value = false;
  }
}

async function analyzeDependencies(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (
    !bridge ||
    typeof bridge.authorizeDependencyAnalysis !== 'function' ||
    typeof bridge.analyzeDependencies !== 'function' ||
    project.sessionState !== 'ACTIVE' ||
    isAnalyzingDependencies.value
  ) {
    operationMessage.value = 'Dependency analysis is unavailable in this desktop build.';
    return;
  }
  const requestGeneration = invalidateInspectorContext();
  resetAnalysisFilters();
  isAnalyzingDependencies.value = true;
  operationError.value = '';
  operationMessage.value = 'Requesting explicit dependency-analysis authorization…';
  try {
    const authorized = (await bridge.authorizeDependencyAnalysis({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
      grantId: project.grantId,
    })) as {
      status: string;
      authorization?: {
        authorizationId: string;
        entryIds: string[];
        snapshot: ProjectStructureSnapshot;
      };
      errors?: string[];
    };
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    if (authorized.status !== 'AUTHORIZED' || !authorized.authorization) {
      dependencyAnalysis.value = {
        status: authorized.status === 'CANCELLED' ? 'CANCELLED' : 'BLOCKED',
        relationships: [],
        internalRelationshipCount: 0,
        externalDependencyCount: 0,
        unresolvedRelationshipCount: 0,
        analyzedFileCount: 0,
        rejectedEntries: [],
        diagnostics: authorized.errors ?? ['DEPENDENCY_ANALYSIS_UNAVAILABLE'],
        limitations: ['Dependency analysis requires explicit authorization.'],
      };
      operationMessage.value = 'Dependency analysis is unavailable for this project.';
      return;
    }
    dependencyAnalysisAuthorizationId.value = authorized.authorization.authorizationId;
    selectedStructure.value = authorized.authorization.snapshot;
    structureTab.value = 'dependencies';
    dependencyAnalysis.value = null;
    const result = (await bridge.analyzeDependencies(
      buildDependencyAnalysisRequest(authorized.authorization),
    )) as DependencyAnalysisResult;
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    dependencyAnalysis.value = result;
    crossRepositoryEvidence.value = (await bridge.listCrossRepositoryEvidence({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
    })) as CrossRepositoryEvidence[];
    operationMessage.value = `Dependency evidence ${dependencyAnalysis.value.status.toLocaleLowerCase()}.`;
  } catch (error) {
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    dependencyAnalysis.value = {
      status: 'FAILED',
      relationships: [],
      internalRelationshipCount: 0,
      externalDependencyCount: 0,
      unresolvedRelationshipCount: 0,
      analyzedFileCount: 0,
      rejectedEntries: [],
      diagnostics: [sanitizedFailureCode(error)],
      limitations: [],
    };
    operationError.value = `Dependency analysis failed (${sanitizedFailureCode(error)}).`;
  } finally {
    isAnalyzingDependencies.value = false;
  }
}

async function analyzeApplication(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (
    !bridge ||
    typeof bridge.authorizeApplicationAnalysis !== 'function' ||
    typeof bridge.analyzeApplication !== 'function' ||
    project.sessionState !== 'ACTIVE' ||
    isAnalyzingApplication.value
  ) {
    operationMessage.value = 'Application analysis is unavailable in this desktop build.';
    return;
  }
  const requestGeneration = invalidateInspectorContext();
  resetAnalysisFilters();
  isAnalyzingApplication.value = true;
  operationError.value = '';
  operationMessage.value = 'Requesting explicit application-analysis authorization…';
  try {
    const authorized = (await bridge.authorizeApplicationAnalysis({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
      grantId: project.grantId,
    })) as {
      status: string;
      authorization?: {
        authorizationId: string;
        entryIds: string[];
        snapshot: ProjectStructureSnapshot;
      };
      errors?: string[];
    };
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    if (authorized.status !== 'AUTHORIZED' || !authorized.authorization) {
      applicationAnalysis.value = {
        status: authorized.status === 'CANCELLED' ? 'CANCELLED' : 'BLOCKED',
        routes: [],
        middleware: [],
        controllers: [],
        services: [],
        frontendComponents: [],
        applications: [],
        routers: [],
        mounts: [],
        routeRegistrationCount: 0,
        uniqueEndpointCount: 0,
        middlewareCount: 0,
        controllerCount: 0,
        serviceCount: 0,
        frontendComponentCount: 0,
        analyzedFileCount: 0,
        rejectedEntries: [],
        diagnostics: authorized.errors ?? ['APPLICATION_ANALYSIS_UNAVAILABLE'],
        limitations: ['Application analysis requires explicit source authorization.'],
      };
      operationMessage.value = 'Application analysis is unavailable for this project.';
      return;
    }
    applicationAnalysisAuthorizationId.value = authorized.authorization.authorizationId;
    selectedStructure.value = authorized.authorization.snapshot;
    structureTab.value = 'application';
    const result = (await bridge.analyzeApplication({
      authorizationId: authorized.authorization.authorizationId,
      entryIds: authorized.authorization.entryIds,
    })) as ApplicationAnalysisResult;
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    applicationAnalysis.value = result;
    operationMessage.value = `Application evidence ${applicationAnalysis.value.status.toLocaleLowerCase()}.`;
  } catch (error) {
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    applicationAnalysis.value = {
      status: 'FAILED',
      routes: [],
      middleware: [],
      controllers: [],
      services: [],
      frontendComponents: [],
      applications: [],
      routers: [],
      mounts: [],
      routeRegistrationCount: 0,
      uniqueEndpointCount: 0,
      middlewareCount: 0,
      controllerCount: 0,
      serviceCount: 0,
      frontendComponentCount: 0,
      analyzedFileCount: 0,
      rejectedEntries: [],
      diagnostics: [sanitizedFailureCode(error)],
      limitations: [],
    };
    operationError.value = `Application analysis failed (${sanitizedFailureCode(error)}).`;
  } finally {
    isAnalyzingApplication.value = false;
  }
}

function rebuildArchitectureProjection(): void {
  const project = selectedProject.value;
  const snapshot = selectedStructure.value;
  if (!project || !snapshot) return;
  const results = [symbolAnalysis.value, dependencyAnalysis.value, applicationAnalysis.value];
  if (
    results.some((result) => !result || ['FAILED', 'BLOCKED', 'CANCELLED'].includes(result.status))
  ) {
    architectureProjection.value = null;
    return;
  }
  // Each analysis authorization makes its own validated structure observation. Their
  // observation IDs differ even when the project has not changed; compare facts to
  // their own authorized snapshot, then keep the final observation for this view.
  const symbolRevision = symbolAnalysis.value?.coverage?.snapshotId;
  const dependencyRevision = dependencyAnalysis.value?.coverage?.snapshotId;
  const applicationRevision = applicationAnalysis.value?.coverage?.snapshotId;
  const symbolHashes = new Map(
    symbolAnalysis.value?.files.map((file) => [file.relativePath, file.sha256]),
  );
  // A fact without a matching symbol input cannot be projected as a supported
  // module relationship. Keep the visible result partial when analyses covered
  // different file sets, even if every overlapping hash still matches.
  const missingSourceFacts =
    dependencyAnalysis.value?.relationships.some(
      (row) => !symbolHashes.has(row.relativeSourcePath),
    ) || applicationAnalysis.value?.routes.some((row) => !symbolHashes.has(row.relativeSourcePath));
  const sourceChanged = (path: string, hash: string) =>
    symbolHashes.has(path) && symbolHashes.get(path) !== hash;
  const applicationFacts = [
    ...(applicationAnalysis.value?.routes ?? []),
    ...(applicationAnalysis.value?.controllers ?? []),
    ...(applicationAnalysis.value?.services ?? []),
    ...(applicationAnalysis.value?.frontendComponents ?? []),
  ];
  if (
    !symbolRevision ||
    !dependencyRevision ||
    !applicationRevision ||
    applicationRevision !== snapshot.snapshotId ||
    dependencyAnalysis.value?.relationships.some((row) => row.snapshotId !== dependencyRevision) ||
    dependencyAnalysis.value?.relationships.some((row) =>
      sourceChanged(row.relativeSourcePath, row.sourceRevision),
    ) ||
    applicationAnalysis.value?.routes.some((row) => row.snapshotId !== applicationRevision) ||
    applicationFacts.some((row) => sourceChanged(row.relativeSourcePath, row.sourceRevision)) ||
    symbolAnalysis.value?.files.some((file) =>
      file.parser.symbols.some((symbol) => symbol.snapshotId !== symbolRevision),
    )
  ) {
    architectureProjection.value = null;
    operationError.value =
      'Architecture evidence spans incompatible revisions. Refresh the project and retry.';
    return;
  }
  const symbolFiles = (symbolAnalysis.value?.files ?? []).map((file) => ({
    relativePath: file.relativePath,
    symbols: file.parser.symbols.map((symbol) => ({
      ...symbol,
      span: {
        relativePath: file.relativePath,
        startLine: symbol.span.startLine,
        startColumn: symbol.span.startColumn,
        endLine: symbol.span.endLine,
        endColumn: symbol.span.endColumn,
      },
    })),
  }));
  const dependencies = (dependencyAnalysis.value?.relationships ?? []).map((relationship) => ({
    relativeSourcePath: relationship.relativeSourcePath,
    resolvedTarget: relationship.resolvedTarget,
    relationshipType: relationship.relationshipType,
    sourceLocation: {
      relativePath: relationship.relativeSourcePath,
      ...relationship.sourceLocation,
    },
    resolutionStatus: relationship.resolutionStatus,
  }));
  const routes = (applicationAnalysis.value?.routes ?? []).map((route) => ({
    relativeSourcePath: route.relativeSourcePath,
    method: route.method,
    declaredPath: route.declaredPath,
    composedPath: route.composedPath,
    handler: route.handler,
    sourceLocation: { relativePath: route.relativeSourcePath, ...route.sourceLocation },
    resolutionStatus: route.resolutionStatus,
  }));
  const facts = buildArchitectureProjection({
    workspaceId: project.workspaceId,
    projectId: project.projectId,
    projectName: project.name,
    snapshotId: snapshot.snapshotId,
    sourceRevision: (symbolAnalysis.value?.files ?? [])
      .map((file) => `${file.relativePath}:${file.sha256}`)
      .sort()
      .join('|'),
    status:
      [
        symbolAnalysis.value?.status,
        dependencyAnalysis.value?.status,
        applicationAnalysis.value?.status,
      ].includes('PARTIAL') ||
      snapshot.status === 'PARTIAL' ||
      missingSourceFacts
        ? 'PARTIAL'
        : 'COMPLETED',
    files: symbolFiles,
    dependencies,
    routes,
  });
  architectureProjection.value = buildModuleProjection(
    facts,
    new Set(
      (applicationAnalysis.value?.frontendComponents ?? []).map((row) => row.relativeSourcePath),
    ),
  );
}

async function viewArchitecture(project: ProjectSession): Promise<void> {
  if (project.sessionState !== 'ACTIVE' || architectureLoading.value) return;
  architectureVisible.value = true;
  architectureLoadStep.value = 'Analyze this project to build a current module map';
  architectureSearch.value = '';
  architectureKindFilter.value = 'ALL';
  architectureSelectedNodeId.value = null;
  architectureSelectedArea.value = null;
  architectureExpandedArea.value = null;
  architectureExpandedNodeId.value = null;
  architectureUserMoved.value = false;
  if (
    architectureProjection.value?.projectId === project.projectId &&
    architectureProjection.value.snapshotId === selectedStructure.value?.snapshotId
  )
    return;
  architectureProjection.value = null;
}

async function analyzeArchitecture(project: ProjectSession): Promise<void> {
  if (project.sessionState !== 'ACTIVE' || architectureLoading.value) return;
  architectureLoading.value = true;
  architectureCancelRequested.value = false;
  architectureLoadStep.value = 'Reading your project';
  operationError.value = '';
  operationMessage.value = 'Building a bounded, read-only architecture projection…';
  const priorTab = structureTab.value;
  try {
    if (!selectedStructure.value) await discoverStructure(project);
    if (architectureCancelRequested.value || selectedProject.value?.projectId !== project.projectId)
      return;
    await analyzeSymbols(project);
    if (architectureCancelRequested.value || selectedProject.value?.projectId !== project.projectId)
      return;
    architectureLoadStep.value = 'Finding the main parts';
    await analyzeDependencies(project);
    if (architectureCancelRequested.value || selectedProject.value?.projectId !== project.projectId)
      return;
    await analyzeApplication(project);
    if (architectureCancelRequested.value || selectedProject.value?.projectId !== project.projectId)
      return;
    if (selectedProject.value?.projectId !== project.projectId || project.sessionState !== 'ACTIVE')
      return;
    architectureLoadStep.value = 'Drawing the map';
    rebuildArchitectureProjection();
    operationMessage.value =
      architectureProjection.value?.status === 'PARTIAL'
        ? 'Architecture Explorer is partial; unknown relationships remain visible as unknown.'
        : 'Architecture Explorer is ready from authorized static evidence.';
  } catch (error) {
    if (architectureCancelRequested.value || selectedProject.value?.projectId !== project.projectId)
      return;
    architectureProjection.value = null;
    operationError.value = `Architecture Explorer unavailable (${sanitizedFailureCode(error)}).`;
  } finally {
    if (selectedProject.value?.projectId === project.projectId) structureTab.value = priorTab;
    architectureLoading.value = false;
    architectureCancelRequested.value = false;
  }
}

function cancelArchitectureAnalysis(): void {
  if (!architectureLoading.value || architectureCancelRequested.value) return;
  architectureCancelRequested.value = true;
  invalidateInspectorContext();
  architectureLoadStep.value = 'Cancelling current analysis';
  operationMessage.value = 'Cancelling after the current bounded read finishes.';
}

function selectArchitectureNode(node: ArchitectureNode): void {
  architectureSelectedNodeId.value = node.id;
  architectureSelectedEdgeId.value = null;
  architectureSelectedArea.value = null;
  clearInspectorSelection();
  if (node.kind === 'MODULE') return;
  if (node.kind === 'FILE') {
    selectedStructureEntryId.value =
      selectedStructure.value?.entries.find(
        (entry) => entry.relativePath === node.location?.relativePath,
      )?.entryId ?? null;
  } else if (node.kind === 'FUNCTION') {
    const symbol = (symbolAnalysis.value?.files ?? [])
      .flatMap((file) =>
        file.parser.symbols.map((item) => ({ ...item, relativePath: file.relativePath })),
      )
      .find(
        (item) => item.name === node.label && item.relativePath === node.location?.relativePath,
      );
    if (symbol) selectSymbol(symbol);
  } else if (node.kind === 'API') {
    const application = applicationRows.value.find(
      (row) =>
        row.relativeSourcePath === node.location?.relativePath &&
        row.sourceLocation.startLine === node.location?.startLine,
    );
    if (application) selectApplication(application);
  }
}

function selectArchitectureEdge(edge: ArchitectureEdge): void {
  architectureSelectedEdgeId.value = edge.id;
  architectureSelectedNodeId.value = null;
  architectureSelectedArea.value = null;
  clearInspectorSelection();
}

function closeArchitecture(): void {
  if (architectureLoading.value) cancelArchitectureAnalysis();
  architectureVisible.value = false;
  architectureSelectedNodeId.value = null;
  architectureSelectedEdgeId.value = null;
  architectureExpandedNodeId.value = null;
  architectureSelectedArea.value = null;
  architectureExpandedArea.value = null;
  architectureMode.value = 'GRAPH';
}

function panArchitecture(direction: 'left' | 'right' | 'up' | 'down'): void {
  architectureUserMoved.value = true;
  const delta = { left: [-80, 0], right: [80, 0], up: [0, -60], down: [0, 60] }[direction];
  architecturePan.value = {
    x: Math.max(-320, Math.min(320, architecturePan.value.x + delta[0])),
    y: Math.max(-240, Math.min(240, architecturePan.value.y + delta[1])),
  };
}

function handleArchitectureWheel(event: WheelEvent): void {
  const canvas = architectureCanvas.value;
  if (!canvas) return;
  event.preventDefault();
  const isZoomGesture = event.ctrlKey || event.metaKey;
  if (!isZoomGesture) {
    architectureUserMoved.value = true;
    architecturePan.value = {
      x: Math.max(
        -Math.max(320, architectureStageWidth.value),
        Math.min(
          Math.max(320, architectureStageWidth.value),
          architecturePan.value.x - event.deltaX,
        ),
      ),
      y: Math.max(
        -Math.max(240, architectureStageHeight.value),
        Math.min(
          Math.max(240, architectureStageHeight.value),
          architecturePan.value.y - event.deltaY,
        ),
      ),
    };
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const focalX = event.clientX - rect.left;
  const focalY = event.clientY - rect.top;
  const previousZoom = architectureZoom.value;
  const nextZoom = Math.max(
    MIN_USER_ZOOM,
    Math.min(1.8, previousZoom * Math.exp(-event.deltaY * 0.01)),
  );
  if (nextZoom === previousZoom) return;
  const contentX = (focalX - architecturePan.value.x) / previousZoom;
  const contentY = (focalY - architecturePan.value.y) / previousZoom;
  architectureUserMoved.value = true;
  architectureZoom.value = nextZoom;
  architecturePan.value = {
    x: focalX - contentX * nextZoom,
    y: focalY - contentY * nextZoom,
  };
}

function handleArchitectureKeydown(event: KeyboardEvent): void {
  if (event.key === '+' || event.key === '=') {
    event.preventDefault();
    architectureUserMoved.value = true;
    architectureZoom.value = Math.min(1.8, architectureZoom.value + 0.1);
  } else if (event.key === '-' || event.key === '_') {
    event.preventDefault();
    architectureUserMoved.value = true;
    architectureZoom.value = Math.max(MIN_USER_ZOOM, architectureZoom.value - 0.1);
  } else if (event.key === '0') {
    event.preventDefault();
    fitArchitecture('overview');
  } else if (
    event.key === 'ArrowLeft' ||
    event.key === 'ArrowRight' ||
    event.key === 'ArrowUp' ||
    event.key === 'ArrowDown'
  ) {
    event.preventDefault();
    panArchitecture(
      ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const)[
        event.key
      ],
    );
  }
}

function setArchitectureLayerFilter(layer: string, event: MouseEvent): void {
  architectureKindFilter.value = layer;
  (event.currentTarget as HTMLElement).closest('details')?.removeAttribute('open');
}

function closeArchitectureLayerFilter(): void {
  architectureLayerFilter.value?.removeAttribute('open');
}

function handleArchitectureLayerFilterOutside(event: MouseEvent): void {
  const target = event.target;
  if (target instanceof Node && !architectureLayerFilter.value?.contains(target))
    closeArchitectureLayerFilter();
}

function startArchitectureDrag(event: PointerEvent): void {
  if (event.button !== 0) return;
  architectureDrag = {
    x: event.clientX,
    y: event.clientY,
    panX: architecturePan.value.x,
    panY: architecturePan.value.y,
  };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}

function moveArchitectureDrag(event: PointerEvent): void {
  if (!architectureDrag) return;
  architectureUserMoved.value = true;
  architecturePan.value = {
    x: architectureDrag.panX + event.clientX - architectureDrag.x,
    y: architectureDrag.panY + event.clientY - architectureDrag.y,
  };
}

function stopArchitectureDrag(): void {
  architectureDrag = null;
}

function resetArchitectureView(): void {
  fitArchitecture();
}

function clearArchitectureSelection(): void {
  architectureSelectedNodeId.value = null;
  architectureSelectedEdgeId.value = null;
  architectureExpandedNodeId.value = null;
  architectureSelectedArea.value = null;
}

function selectArchitectureArea(name: string): void {
  architectureSelectedArea.value = name;
  architectureSelectedNodeId.value = null;
  architectureSelectedEdgeId.value = null;
  clearInspectorSelection();
}

function expandArchitectureNode(): void {
  if (architectureSelectedNodeId.value)
    architectureExpandedNodeId.value = architectureSelectedNodeId.value;
}

async function analyzeDataBoundaries(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (
    !bridge ||
    typeof bridge.authorizeDataBoundaries !== 'function' ||
    typeof bridge.analyzeDataBoundaries !== 'function' ||
    project.sessionState !== 'ACTIVE' ||
    isAnalyzingDataBoundaries.value
  ) {
    operationMessage.value = 'Data and Boundaries analysis is unavailable in this desktop build.';
    return;
  }
  const requestGeneration = invalidateInspectorContext();
  resetAnalysisFilters();
  isAnalyzingDataBoundaries.value = true;
  operationError.value = '';
  operationMessage.value = 'Requesting explicit data-analysis authorization…';
  try {
    const authorized = (await bridge.authorizeDataBoundaries({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
      grantId: project.grantId,
    })) as {
      status: string;
      authorization?: {
        authorizationId: string;
        entryIds: string[];
        snapshot: ProjectStructureSnapshot;
      };
      errors?: string[];
    };
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    if (authorized.status !== 'AUTHORIZED' || !authorized.authorization) {
      dataBoundariesAnalysis.value = {
        status: authorized.status === 'CANCELLED' ? 'CANCELLED' : 'BLOCKED',
        evidence: [],
        counts: {},
        analyzedFileCount: 0,
        rejectedEntries: [],
        diagnostics: authorized.errors ?? ['DATA_BOUNDARIES_ANALYSIS_UNAVAILABLE'],
        limitations: ['Data and Boundaries analysis requires explicit source authorization.'],
      };
      operationMessage.value = 'Data and Boundaries analysis is unavailable for this project.';
      return;
    }
    dataBoundariesAuthorizationId.value = authorized.authorization.authorizationId;
    selectedStructure.value = authorized.authorization.snapshot;
    structureTab.value = 'data';
    const result = (await bridge.analyzeDataBoundaries({
      authorizationId: authorized.authorization.authorizationId,
      entryIds: authorized.authorization.entryIds,
    })) as DataBoundariesAnalysisResult;
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    dataBoundariesAnalysis.value = result;
    operationMessage.value = `Data and Boundaries evidence ${dataBoundariesAnalysis.value.status.toLocaleLowerCase()}.`;
  } catch (error) {
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    dataBoundariesAnalysis.value = {
      status: 'FAILED',
      evidence: [],
      counts: {},
      analyzedFileCount: 0,
      rejectedEntries: [],
      diagnostics: [sanitizedFailureCode(error)],
      limitations: [],
    };
    operationError.value = `Data and Boundaries analysis failed (${sanitizedFailureCode(error)}).`;
  } finally {
    isAnalyzingDataBoundaries.value = false;
  }
}

async function analyzeConfigurationRules(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (
    !bridge ||
    typeof bridge.authorizeConfigurationRules !== 'function' ||
    typeof bridge.analyzeConfigurationRules !== 'function' ||
    project.sessionState !== 'ACTIVE' ||
    isAnalyzingConfigurationRules.value
  ) {
    operationMessage.value =
      'Configuration and Rules analysis is unavailable in this desktop build.';
    return;
  }
  const requestGeneration = invalidateInspectorContext();
  resetAnalysisFilters();
  isAnalyzingConfigurationRules.value = true;
  operationError.value = '';
  operationMessage.value = 'Requesting explicit configuration-and-rules authorization…';
  try {
    const authorized = (await bridge.authorizeConfigurationRules({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
      grantId: project.grantId,
    })) as {
      status: string;
      authorization?: {
        authorizationId: string;
        entryIds: string[];
        snapshot: ProjectStructureSnapshot;
      };
      errors?: string[];
    };
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    if (authorized.status !== 'AUTHORIZED' || !authorized.authorization) {
      configurationRulesAnalysis.value = {
        status: authorized.status === 'CANCELLED' ? 'CANCELLED' : 'BLOCKED',
        configuration: [],
        businessRules: [],
        runtimeDependencies: [],
        unsupportedPatterns: [],
        counts: {},
        analyzedFileCount: 0,
        rejectedEntries: [],
        diagnostics: authorized.errors ?? ['CONFIGURATION_RULES_ANALYSIS_UNAVAILABLE'],
        limitations: ['Configuration and Rules analysis requires explicit source authorization.'],
      };
      operationMessage.value = 'Configuration and Rules analysis is unavailable for this project.';
      return;
    }
    configurationRulesAuthorizationId.value = authorized.authorization.authorizationId;
    selectedStructure.value = authorized.authorization.snapshot;
    structureTab.value = 'configuration';
    const result = (await bridge.analyzeConfigurationRules({
      authorizationId: authorized.authorization.authorizationId,
      entryIds: authorized.authorization.entryIds,
    })) as ConfigurationRulesAnalysisResult;
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    configurationRulesAnalysis.value = result;
    operationMessage.value = `Configuration and Rules evidence ${result.status.toLocaleLowerCase()}.`;
  } catch (error) {
    if (
      requestGeneration !== inspectorGeneration.value ||
      selectedProject.value?.projectId !== project.projectId
    )
      return;
    configurationRulesAnalysis.value = {
      status: 'FAILED',
      configuration: [],
      businessRules: [],
      runtimeDependencies: [],
      unsupportedPatterns: [],
      counts: {},
      analyzedFileCount: 0,
      rejectedEntries: [],
      diagnostics: [sanitizedFailureCode(error)],
      limitations: [],
    };
    operationError.value = `Configuration and Rules analysis failed (${sanitizedFailureCode(error)}).`;
  } finally {
    isAnalyzingConfigurationRules.value = false;
  }
}

function toggleStructurePath(relativePath: string): void {
  const next = new Set(expandedStructurePaths.value);
  if (next.has(relativePath)) next.delete(relativePath);
  else next.add(relativePath);
  expandedStructurePaths.value = next;
}

function structureBasename(relativePath: string): string {
  if (!relativePath) return selectedProject.value?.name ?? 'Project root';
  return relativePath.split('/').at(-1) ?? relativePath;
}

function structureDepth(relativePath: string): number {
  return relativePath ? relativePath.split('/').length : 0;
}

function selectStructureEntry(entryId: string): void {
  invalidateInspectorContext();
  selectedStructureEntryId.value = entryId;
  selectedSymbol.value = null;
  selectedDependency.value = null;
  selectedApplication.value = null;
  selectedDataBoundary.value = null;
  selectedDataBoundary.value = null;
}

function selectSymbol(symbol: SymbolEvidence & { relativePath: string }): void {
  if (
    !evidenceMatchesCurrentContext(
      {
        id: symbol.symbolId,
        projectId: symbol.projectId,
        snapshotId: symbol.snapshotId,
      },
      'symbols',
    )
  ) {
    clearInspectorSelection();
    return;
  }
  selectedSymbol.value = symbol;
  selectedDataBoundary.value = null;
  selectedStructureEntryId.value =
    selectedStructure.value?.entries.find((entry) => entry.relativePath === symbol.relativePath)
      ?.entryId ?? null;
  selectedDependency.value = null;
  selectedApplication.value = null;
  selectedDataBoundary.value = null;
}

function selectDependency(relationship: DependencyRelationship): void {
  if (
    !evidenceMatchesCurrentContext(
      {
        id: `${relationship.relativeSourcePath}:${relationship.sourceLocation.startOffset}:${relationship.relationshipType}:${relationship.dependencyTarget}`,
        projectId: relationship.projectId,
        snapshotId: relationship.snapshotId,
        sourceRevision: relationship.sourceRevision,
      },
      'dependencies',
    )
  ) {
    clearInspectorSelection();
    return;
  }
  selectedDependency.value = relationship;
  selectedDataBoundary.value = null;
  selectedSymbol.value = null;
  selectedApplication.value = null;
}

function selectApplication(row: ApplicationEvidenceRow): void {
  if (!evidenceMatchesCurrentContext(row, 'application')) {
    clearInspectorSelection();
    return;
  }
  selectedApplication.value = row;
  selectedDataBoundary.value = null;
  selectedSymbol.value = null;
  selectedDependency.value = null;
  selectedStructureEntryId.value =
    selectedStructure.value?.entries.find((entry) => entry.relativePath === row.relativeSourcePath)
      ?.entryId ?? null;
}

function selectDataBoundary(item: DataBoundaryEvidence): void {
  if (!evidenceMatchesCurrentContext(item, 'data')) {
    clearInspectorSelection();
    return;
  }
  selectedApplication.value = null;
  selectedDataBoundary.value = item;
  selectedSymbol.value = null;
  selectedDependency.value = null;
}

function selectConfigurationEvidence(
  item: ConfigurationEvidence | BusinessRuleEvidence | RuntimeDependencyEvidence,
): void {
  if (!evidenceMatchesCurrentContext(item, 'configuration')) {
    clearInspectorSelection();
    return;
  }
  selectedConfigurationEvidence.value = item;
  selectedApplication.value = null;
  selectedDataBoundary.value = null;
  selectedSymbol.value = null;
  selectedDependency.value = null;
}

function expandAllStructure(): void {
  expandedStructurePaths.value = new Set(
    (selectedStructure.value?.entries ?? [])
      .filter((entry) => entry.kind === 'DIRECTORY')
      .map((entry) => entry.relativePath),
  );
}

function collapseAllStructure(): void {
  expandedStructurePaths.value = new Set(['']);
}

function backToWorkspace(): void {
  invalidateInspectorContext();
  resetAnalysisFilters();
  selectedStructure.value = null;
  architectureVisible.value = false;
  architectureProjection.value = null;
  architectureSelectedNodeId.value = null;
  expandedStructurePaths.value = new Set(['']);
  symbolAnalysis.value = null;
  symbolAnalysisAuthorizationId.value = null;
  applicationAnalysis.value = null;
  applicationAnalysisAuthorizationId.value = null;
  dataBoundariesAnalysis.value = null;
  dataBoundariesAuthorizationId.value = null;
  configurationRulesAnalysis.value = null;
  configurationRulesAuthorizationId.value = null;
  operationMessage.value = '';
  operationError.value = '';
}

async function reconnectProject(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge || isConnecting.value) return;
  isConnecting.value = true;
  operationMessage.value = '';
  operationError.value = '';
  try {
    const result = (await bridge.reconnectProject({
      workspaceId: project.workspaceId,
      projectId: project.projectId,
    })) as { status?: string; code?: string; state?: WorkspaceState };
    if (result.status === 'RECONNECTED' && result.state) {
      applyWorkspaceState(result.state);
      operationMessage.value = `${project.name} reconnected with a new read-only grant.`;
    } else if (
      result.status === 'ERROR' &&
      ['NOT_FOUND', 'ACCESS_DENIED', 'NOT_DIRECTORY', 'RECONNECT_ROOT_MISMATCH'].includes(
        result.code ?? '',
      )
    ) {
      operationError.value = `${project.name} could not be verified at its saved folder. Choose the folder again to reconnect it.`;
    } else if (result.status === 'DUPLICATE') {
      operationError.value = `${project.name} is already connected to this workspace.`;
    } else {
      operationError.value = `Reconnection failed: ${result.code ?? 'unknown error'}.`;
    }
  } catch {
    operationError.value = 'The project could not be reconnected.';
  } finally {
    isConnecting.value = false;
  }
}

async function reconnectProjectWithPicker(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge || isConnecting.value) return;
  isConnecting.value = true;
  operationMessage.value = '';
  operationError.value = '';
  try {
    const result = (await bridge.selectFolder({
      projectName: project.name,
      role: project.role,
      reconnectProjectId: project.projectId,
    })) as { status?: string; code?: string; state?: WorkspaceState };
    if (result.status === 'CANCELLED')
      operationMessage.value = 'Reconnection cancelled; project state unchanged.';
    else if (result.status === 'RECONNECTED' && result.state) {
      applyWorkspaceState(result.state);
      operationMessage.value = `${project.name} reconnected with a new read-only grant.`;
    } else if (result.status === 'ERROR')
      operationError.value = `Reconnection failed: ${result.code ?? 'unknown error'}.`;
  } catch {
    operationError.value = 'The project could not be reconnected.';
  } finally {
    isConnecting.value = false;
  }
}

async function disconnectProject(project: ProjectSession): Promise<void> {
  const bridge = getDesktopBridge();
  if (!bridge) return;
  operationMessage.value = '';
  operationError.value = '';
  try {
    applyWorkspaceState(
      (await bridge.disconnectProject({
        workspaceId: project.workspaceId,
        projectId: project.projectId,
      })) as WorkspaceState,
    );
    operationMessage.value = `${project.name} disconnected; its read-only grant was revoked.`;
  } catch {
    operationError.value = 'The project could not be disconnected.';
  }
}
</script>

<template>
  <div class="shell">
    <header class="toolbar">
      <div class="wordmark" aria-label="DevAtlas AI">
        <img src="/branding/devatlas-logo.png" alt="" />
        <span>Dev<span>Atlas</span> <small>AI</small></span>
      </div>
      <div class="toolbar-title">Engineering intelligence workspace</div>
      <div class="toolbar-state">
        Local-first · Read-only · Core engine {{ metadata?.coreEngine.state ?? 'STARTING' }}
      </div>
    </header>
    <div
      class="body"
      :class="{ 'sidebar-collapsed': collapsed, 'inspector-collapsed': inspectorCollapsed }"
    >
      <aside class="sidebar" :class="{ collapsed }">
        <div class="brand-header">
          <img src="/branding/devatlas-logo.png" alt="DevAtlas AI" />
          <div v-if="!collapsed" class="brand-copy">
            <strong>DevAtlas AI</strong>
            <span>See it execute.</span>
          </div>
          <button
            class="collapse"
            type="button"
            :aria-label="collapsed ? 'Expand navigation' : 'Collapse navigation'"
            @click="collapsed = !collapsed"
          >
            {{ collapsed ? '›' : '‹' }}
          </button>
        </div>
        <div class="sidebar-navigation">
          <nav aria-label="Primary navigation">
            <label v-if="!collapsed" class="module-search-label">
              <span>Search modules</span>
              <input v-model="moduleSearch" type="search" placeholder="Name, ID or group" />
              <button v-if="moduleSearch" type="button" @click="moduleSearch = ''">
                Clear search
              </button>
            </label>
            <p v-if="!navigationGroups.length" class="nav-empty">No modules match this search.</p>
            <section v-for="group in navigationGroups" :key="group.label" class="nav-group">
              <button
                class="nav-group-toggle"
                type="button"
                :aria-expanded="expandedGroups.has(group.label)"
                :title="`${group.label} navigation group`"
                @click="toggleGroup(group.label)"
              >
                <span class="nav-icon" aria-hidden="true">{{ group.icon }}</span>
                <span v-if="!collapsed">{{ group.label }}</span>
                <span v-if="!collapsed" class="nav-group-caret" aria-hidden="true">
                  {{ expandedGroups.has(group.label) ? '⌄' : '›' }}
                </span>
              </button>
              <div v-if="expandedGroups.has(group.label)" class="nav-module-list">
                <button
                  v-for="module in group.modules"
                  :key="module.id"
                  class="nav-module"
                  :class="{ active: activeModuleId === module.id }"
                  type="button"
                  :title="`${module.id} · ${module.title} · ${module.status}`"
                  @click="selectModule(module.id)"
                >
                  <span class="nav-module-id" aria-hidden="true">{{ module.id }}</span>
                  <span v-if="!collapsed" class="nav-module-title">{{ module.title }}</span>
                  <span v-if="!collapsed" class="nav-module-status">{{ module.status }}</span>
                </button>
              </div>
            </section>
          </nav>
        </div>
      </aside>
      <main
        class="workspace"
        :class="{ registered: Boolean(workspaceState.registeredProjectCount) }"
      >
        <template v-if="architectureVisible && selectedProject">
          <section class="architecture-workspace" aria-labelledby="architecture-workspace-title">
            <header class="structure-header architecture-workspace-header">
              <div class="structure-header-copy">
                <button type="button" class="secondary-action" @click="closeArchitecture">
                  ← Back to analysis
                </button>
                <h1 id="architecture-workspace-title" :title="selectedProject.name">
                  {{ selectedProject.name }}
                </h1>
                <span class="project-status connected"><i aria-hidden="true"></i> Connected</span>
              </div>
              <div class="structure-header-meta">
                <span>Read-only</span>
              </div>
            </header>
            <div class="architecture-workspace-titlebar">
              <div>
                <strong>Architecture Explorer</strong>
                <span v-if="architectureProjection">
                  · {{ architectureProjection.status }} · {{ visibleArchitectureNodes.length }}/{{
                    architectureProjection.nodes.length
                  }}
                  modules · {{ visibleArchitectureEdges.length }}/{{
                    architectureProjection.edges.length
                  }}
                  connections</span
                >
                <span v-else> · {{ architectureLoadStep || 'Ready to analyze' }}</span>
              </div>
              <span
                v-if="architectureProjection?.truncated"
                class="architecture-limit"
                role="status"
                >Showing bounded graph limits</span
              >
            </div>
            <div class="architecture-toolbar">
              <div class="architecture-mode-switch" role="group" aria-label="Architecture view">
                <button
                  type="button"
                  :class="{ active: architectureMode === 'GRAPH' }"
                  @click="architectureMode = 'GRAPH'"
                >
                  Graph
                </button>
                <button
                  type="button"
                  :class="{ active: architectureMode === 'TABLE' }"
                  @click="architectureMode = 'TABLE'"
                >
                  Table
                </button>
              </div>
              <input
                v-model="architectureSearch"
                aria-label="Search architecture modules and areas"
                placeholder="Search modules or areas"
              />
              <details
                ref="architectureLayerFilter"
                class="architecture-layer-filter"
                @keydown.esc="closeArchitectureLayerFilter"
              >
                <summary aria-label="Filter architecture layer">
                  {{ architectureKindFilter === 'ALL' ? 'All layers' : architectureKindFilter }}
                </summary>
                <div
                  class="architecture-layer-options"
                  role="listbox"
                  aria-label="Architecture layers"
                >
                  <button
                    type="button"
                    role="option"
                    :aria-selected="architectureKindFilter === 'ALL'"
                    @click="setArchitectureLayerFilter('ALL', $event)"
                  >
                    All layers
                  </button>
                  <button
                    v-for="layer in architectureAvailableLayers"
                    :key="layer"
                    type="button"
                    role="option"
                    :aria-selected="architectureKindFilter === layer"
                    @click="setArchitectureLayerFilter(layer, $event)"
                  >
                    {{ layer }}
                  </button>
                </div>
              </details>
              <button
                v-if="!architectureProjection"
                type="button"
                class="primary-action"
                :disabled="architectureLoading"
                @click="analyzeArchitecture(selectedProject)"
              >
                {{ architectureLoading ? architectureLoadStep : 'Analyze' }}
              </button>
              <button
                v-else
                type="button"
                class="secondary-action"
                :disabled="architectureLoading"
                @click="analyzeArchitecture(selectedProject)"
              >
                Refresh map
              </button>
              <button
                v-if="architectureLoading"
                type="button"
                class="secondary-action"
                :disabled="architectureCancelRequested"
                @click="cancelArchitectureAnalysis"
              >
                {{ architectureCancelRequested ? 'Cancelling…' : 'Cancel analysis' }}
              </button>
              <details class="architecture-more">
                <summary>More</summary>
                <button
                  type="button"
                  :disabled="isUpdatingKnowledge"
                  @click="refreshKnowledge(selectedProject)"
                >
                  Refresh knowledge
                </button>
                <button
                  type="button"
                  :disabled="!architectureSelectedNodeId"
                  @click="expandArchitectureNode"
                >
                  Show one hop
                </button>
              </details>
            </div>
            <div class="architecture-summary">
              <p class="architecture-note" role="status">
                {{ architectureProjectType }} ·
                {{ architectureProjection?.nodes.length ?? 0 }} modules ·
                {{ architectureProjection?.edges.length ?? 0 }} supported connections ·
                {{ symbolAnalysis?.coverage?.counts.parsedInputs ?? 0 }}/{{
                  symbolAnalysis?.coverage?.counts.eligibleSourceFiles ?? 0
                }}
                eligible files analyzed.
                {{
                  architectureProjection?.status === 'PARTIAL'
                    ? 'Partial coverage: unseen relationships are unknown.'
                    : ''
                }}
                {{
                  architectureMode === 'GRAPH' && !architectureWholeGraphFits
                    ? 'Wide map: pan to view remaining layers at readable size.'
                    : ''
                }}
              </p>
              <div
                v-if="architectureProjection && architectureMode === 'GRAPH'"
                class="architecture-legend"
                aria-label="Visible architecture layers"
              >
                <span v-for="layer in architectureLayout.layers" :key="layer" :data-layer="layer"
                  ><i aria-hidden="true"></i>{{ layer }}</span
                >
              </div>
            </div>
            <div
              v-if="architectureProjection && architectureMode === 'GRAPH'"
              class="architecture-graph-pane"
            >
              <div
                ref="architectureCanvas"
                class="architecture-canvas"
                role="application"
                aria-label="Interactive architecture graph. Select a module or use the canvas navigation controls."
                @click.self="clearArchitectureSelection"
                tabindex="0"
                @wheel="handleArchitectureWheel"
                @keydown="handleArchitectureKeydown"
              >
                <span class="architecture-gesture-hint" aria-hidden="true">
                  Pinch to zoom · two-finger pan · Ctrl/⌘ + wheel to zoom
                </span>
                <p v-if="architectureProjection.nodes.length === 0" class="analysis-empty-state">
                  No eligible analyzed modules were found in this project. Coverage and unsupported
                  inputs remain available in the analysis tabs.
                </p>
                <div
                  v-else
                  class="architecture-graph-viewport"
                  :style="{
                    transform: `translate(${architecturePan.x}px, ${architecturePan.y}px) scale(${architectureZoom})`,
                  }"
                >
                  <div
                    class="architecture-graph-stage"
                    :style="{
                      width: `${architectureStageWidth}px`,
                      minHeight: `${architectureStageHeight}px`,
                    }"
                    @click.self="clearArchitectureSelection"
                    @pointerdown.self="startArchitectureDrag"
                    @pointermove="moveArchitectureDrag"
                    @pointerup="stopArchitectureDrag"
                    @pointercancel="stopArchitectureDrag"
                  >
                    <svg
                      class="architecture-graph-svg"
                      :style="{
                        width: `${architectureStageWidth}px`,
                        height: `${architectureStageHeight}px`,
                      }"
                      :viewBox="`0 0 ${architectureStageWidth} ${architectureStageHeight}`"
                      aria-label="Directional architecture relationships"
                    >
                      <defs>
                        <marker
                          id="architecture-arrow"
                          markerWidth="8"
                          markerHeight="8"
                          refX="7"
                          refY="4"
                          orient="auto"
                        >
                          <path d="M0,0 L8,4 L0,8 z" />
                        </marker>
                        <marker
                          id="architecture-arrow-traced"
                          markerWidth="8"
                          markerHeight="8"
                          refX="7"
                          refY="4"
                          orient="auto"
                        >
                          <path d="M0,0 L8,4 L0,8 z" />
                        </marker>
                      </defs>
                      <text
                        v-for="heading in architectureLayerHeadings"
                        :key="heading.layer"
                        class="architecture-layer-heading"
                        :data-layer="heading.layer"
                        :x="heading.x"
                        y="26"
                      >
                        {{ heading.layer }}
                      </text>
                      <g
                        v-for="item in architectureLayout.paths"
                        :key="item.edge.id"
                        class="architecture-edge"
                        :class="{
                          selected: architectureSelectedEdgeId === item.edge.id,
                          traced:
                            architectureSelectedNodeId &&
                            architectureTraceIds.has(item.edge.source) &&
                            architectureTraceIds.has(item.edge.target),
                          dimmed:
                            architectureTrace &&
                            !architectureTraceIds.has(item.edge.source) &&
                            !architectureTraceIds.has(item.edge.target),
                        }"
                        @click="selectArchitectureEdge(item.edge)"
                      >
                        <path class="architecture-edge-hit" :d="item.d ?? ''" />
                        <path
                          class="architecture-edge-line"
                          :d="item.d ?? ''"
                          :marker-end="
                            architectureSelectedEdgeId === item.edge.id ||
                            (architectureSelectedNodeId &&
                              architectureTraceIds.has(item.edge.source) &&
                              architectureTraceIds.has(item.edge.target))
                              ? 'url(#architecture-arrow-traced)'
                              : 'url(#architecture-arrow)'
                          "
                        />
                        <title>
                          {{ item.edge.kind }}:
                          {{
                            architectureProjection.nodes.find(
                              (node) => node.id === item.edge.source,
                            )?.label
                          }}
                          to
                          {{
                            architectureProjection.nodes.find(
                              (node) => node.id === item.edge.target,
                            )?.label
                          }}
                        </title>
                      </g>
                    </svg>
                    <button
                      v-for="item in architectureLayoutNodes"
                      :key="item.node.id"
                      type="button"
                      class="architecture-node"
                      :data-layer="item.node.layer"
                      :class="[
                        `architecture-node-${item.node.kind.toLowerCase()}`,
                        {
                          selected: architectureSelectedNodeId === item.node.id,
                          dimmed: architectureTrace && !architectureTraceIds.has(item.node.id),
                        },
                      ]"
                      :style="{ left: `${item.x}px`, top: `${item.y}px` }"
                      :aria-label="`${item.node.kind}: ${item.node.label}`"
                      :title="`${item.node.kind}: ${item.node.label} · ${item.node.location ? `${item.node.location.relativePath}:${item.node.location.startLine}:${item.node.location.startColumn}` : 'Project metadata'}`"
                      @click="selectArchitectureNode(item.node)"
                    >
                      <strong>{{ item.node.label.split(' · ')[0] }}</strong><small
                        >{{ item.node.files?.length ?? 0 }}
                        {{ item.node.files?.length === 1 ? 'file' : 'files' }} ·
                        {{
                          architectureProjection.edges.filter(
                            (edge) => edge.source === item.node.id || edge.target === item.node.id,
                          ).length
                        }}
                        {{
                          architectureProjection.edges.filter(
                            (edge) => edge.source === item.node.id || edge.target === item.node.id,
                          ).length === 1
                            ? 'link'
                            : 'links'
                        }}</small
                      >
                    </button>
                  </div>
                </div>
                <div class="architecture-canvas-controls" aria-label="Graph navigation">
                  <button
                    type="button"
                    title="Zoom in"
                    aria-label="Zoom in"
                    @click="
                      architectureUserMoved = true;
                      architectureZoom = Math.min(1.8, architectureZoom + 0.1);
                    "
                  >
                    +
                  </button>
                  <button
                    type="button"
                    title="Zoom out"
                    aria-label="Zoom out"
                    @click="
                      architectureUserMoved = true;
                      architectureZoom = Math.max(0.35, architectureZoom - 0.1);
                    "
                  >
                    −
                  </button>
                  <button
                    type="button"
                    title="Fit overview"
                    aria-label="Fit overview"
                    @click="fitArchitecture('overview')"
                  >
                    ⛶
                  </button>
                  <button
                    type="button"
                    title="Clear selection"
                    aria-label="Clear selection"
                    @click="clearArchitectureSelection"
                  >
                    ×
                  </button>
                  <button
                    type="button"
                    title="Pan left"
                    aria-label="Pan graph left"
                    @click="panArchitecture('left')"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    title="Pan right"
                    aria-label="Pan graph right"
                    @click="panArchitecture('right')"
                  >
                    →
                  </button>
                  <button
                    type="button"
                    title="Pan up"
                    aria-label="Pan graph up"
                    @click="panArchitecture('up')"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    title="Pan down"
                    aria-label="Pan graph down"
                    @click="panArchitecture('down')"
                  >
                    ↓
                  </button>
                </div>
              </div>
              <aside
                v-if="false"
                class="architecture-relationship-panel"
                aria-label="Visible architecture relationships"
              >
                <h2>Relationships</h2>
                <button
                  v-for="edge in visibleArchitectureEdges"
                  :key="`relationship-${edge.id}`"
                  type="button"
                  class="architecture-relationship"
                  :class="{ selected: architectureSelectedEdgeId === edge.id }"
                  @click="selectArchitectureEdge(edge)"
                >
                  <strong
                    >{{
                      architectureProjection.nodes.find((node) => node.id === edge.source)?.label
                    }}
                    <span aria-hidden="true">→</span>
                    {{
                      architectureProjection.nodes.find((node) => node.id === edge.target)?.label
                    }}</strong
                  >
                  <span
                    >{{ edge.kind }} ·
                    {{ edge.location?.relativePath ?? 'derived from authorized evidence'
                    }}<span v-if="edge.location"
                      >:{{ edge.location.startLine }}:{{ edge.location.startColumn }}</span
                    ></span
                  >
                </button>
                <p v-if="!visibleArchitectureEdges.length" class="analysis-empty-state">
                  No visible relationships for this filtered context.
                </p>
              </aside>
            </div>
            <div v-else-if="architectureProjection" class="architecture-table-mode">
              <table class="architecture-table">
                <caption>
                  Project areas from analyzed source facts. Select an area to inspect its modules.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Area</th>
                    <th scope="col">Analyzed files</th>
                    <th scope="col">Modules</th>
                    <th scope="col">Connected to</th>
                    <th scope="col">Details</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="area in architectureAreas" :key="area.name">
                    <tr
                      tabindex="0"
                      :class="{ selected: architectureSelectedArea === area.name }"
                      @click="selectArchitectureArea(area.name)"
                      @keydown.enter="selectArchitectureArea(area.name)"
                    >
                      <th scope="row">{{ area.name }}</th>
                      <td>{{ area.files.length }}</td>
                      <td>{{ area.modules.length }}</td>
                      <td>
                        {{ area.connectedTo.join(', ') || 'No cross-area links in analyzed scope' }}
                      </td>
                      <td>
                        <button
                          type="button"
                          class="secondary-action"
                          :aria-expanded="architectureExpandedArea === area.name"
                          :aria-label="`Show modules in ${area.name}`"
                          @click.stop="
                            architectureExpandedArea =
                              architectureExpandedArea === area.name ? null : area.name;
                            selectArchitectureArea(area.name);
                          "
                        >
                          {{ architectureExpandedArea === area.name ? 'Hide' : 'Open' }}
                        </button>
                      </td>
                    </tr>
                    <tr
                      v-if="architectureExpandedArea === area.name"
                      class="architecture-area-detail"
                    >
                      <td colspan="5">
                        <button
                          v-for="module in area.modules"
                          :key="module.id"
                          type="button"
                          class="inspector-related-link"
                          @click="selectArchitectureNode(module)"
                        >
                          {{ module.layer }} · {{ module.files?.length ?? 0 }}
                          {{ module.files?.length === 1 ? 'file' : 'files' }}
                        </button>
                      </td>
                    </tr>
                  </template>
                </tbody>
              </table>
              <div class="architecture-table-footer">
                {{ architectureAreas.length }} areas shown ·
                {{ visibleArchitectureNodes.length }} modules ·
                {{ visibleArchitectureEdges.length }} visible connections
              </div>
            </div>
            <div v-else class="analysis-empty-state">
              <strong>{{
                architectureLoading
                  ? architectureLoadStep
                  : 'Architecture map needs current evidence.'
              }}</strong>
              <span>{{
                operationError ||
                'Choose Analyze architecture to authorize bounded source analysis. No project code is executed.'
              }}</span>
            </div>
          </section>
        </template>
        <template v-else-if="selectedStructure && selectedProject">
          <section class="structure-view" aria-labelledby="structure-view-title">
            <header class="structure-header">
              <div class="structure-header-copy">
                <button type="button" class="secondary-action" @click="backToWorkspace">
                  ← Back to Workspace
                </button>
                <h1 id="structure-view-title">{{ selectedProject.name }}</h1>
                <span class="project-status connected"><i aria-hidden="true"></i> Connected</span>
              </div>
              <div class="structure-header-meta">
                <span>{{ selectedStructure.status }}</span>
                <span>Read-only</span>
                <details>
                  <summary>Metadata</summary>
                  <span>metadata-only, read-only access · no source contents exposed</span>
                </details>
                <button
                  type="button"
                  class="secondary-action compact-header-action"
                  :disabled="isUpdatingKnowledge"
                  @click="refreshKnowledge(selectedProject)"
                >
                  {{ isUpdatingKnowledge ? 'Updating…' : 'Refresh knowledge' }}
                </button>
                <button
                  type="button"
                  class="primary-action compact-header-action"
                  :disabled="architectureLoading"
                  @click="viewArchitecture(selectedProject)"
                >
                  {{ architectureLoading ? 'Building…' : 'View Architecture' }}
                </button>
              </div>
            </header>
            <div class="structure-overview">
              <div class="structure-summary" aria-label="Project structure summary">
                <span
                  ><strong>{{ structureFileCount }}</strong> files</span
                >
                <span
                  ><strong>{{ structureDirectoryCount }}</strong> directories</span
                >
                <span
                  ><strong>{{ structureEntryCount }}</strong> total entries</span
                >
                <span
                  >Depth ≤ {{ selectedStructure.limits.maxDepth }} · Entry limit
                  {{ selectedStructure.limits.maxEntries }}</span
                >
                <span class="future-branch-slot"
                  >Branch-aware workspace · branch selection planned</span
                >
              </div>
              <div
                v-if="knowledgeStatus && knowledgeStatusProjectId === selectedProject.projectId"
                class="structure-knowledge"
              >
                <p class="knowledge-status" role="status">
                  Knowledge {{ knowledgeStatus.state.toLocaleLowerCase() }} ·
                  {{ knowledgeStatus.reusedFiles }} reused ·
                  {{ knowledgeStatus.reparsedFiles }} reparsed ·
                  {{ knowledgeStatus.invalidatedFacts }} invalidated
                  <span v-if="knowledgeStatus.unknownFiles">
                    · {{ knowledgeStatus.unknownFiles }} unknown</span
                  >
                </p>
                <details v-if="knowledgeStatus.changeDetails.length" class="knowledge-changes">
                  <summary>View changes ({{ knowledgeStatus.changeDetails.length }})</summary>
                  <div class="knowledge-change-list" role="list" aria-label="Knowledge changes">
                    <div
                      v-for="change in knowledgeStatus.changeDetails"
                      :key="`${change.relativePath}:${change.classification}`"
                      class="knowledge-change"
                      role="listitem"
                    >
                      <strong>{{ change.classification.replaceAll('_', ' ') }}</strong>
                      <span>{{ change.relativePath }}</span>
                      <span>{{ change.processing.toLocaleLowerCase() }} · {{ change.reason }}</span>
                    </div>
                  </div>
                </details>
              </div>
            </div>
            <div class="structure-tabs" role="tablist" aria-label="Project evidence views">
              <button
                type="button"
                role="tab"
                :aria-selected="structureTab === 'structure'"
                :class="{ active: structureTab === 'structure' }"
                @click="setStructureTab('structure')"
              >
                Structure
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="structureTab === 'symbols'"
                :class="{ active: structureTab === 'symbols' }"
                @click="setStructureTab('symbols')"
              >
                Symbols
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="structureTab === 'dependencies'"
                :class="{ active: structureTab === 'dependencies' }"
                @click="setStructureTab('dependencies')"
              >
                Dependencies
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="structureTab === 'application'"
                :class="{ active: structureTab === 'application' }"
                @click="setStructureTab('application')"
              >
                Application
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="structureTab === 'data'"
                :class="{ active: structureTab === 'data' }"
                @click="setStructureTab('data')"
              >
                Data &amp; Boundaries
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="structureTab === 'configuration'"
                :class="{ active: structureTab === 'configuration' }"
                @click="setStructureTab('configuration')"
              >
                Configuration &amp; Rules
              </button>
            </div>
            <section
              v-if="false"
              class="architecture-explorer"
              aria-labelledby="architecture-explorer-title"
            >
              <div class="architecture-header">
                <div>
                  <strong id="architecture-explorer-title">Architecture Explorer</strong>
                  <span v-if="architectureProjection">
                    · {{ architectureProjection.status }} ·
                    {{ architectureProjection.nodes.length }} nodes ·
                    {{ architectureProjection.edges.length }} relationships</span
                  >
                  <span v-else> · authorize a project to build the bounded projection</span>
                </div>
                <div class="architecture-controls">
                  <input
                    v-model="architectureSearch"
                    aria-label="Search architecture"
                    placeholder="Search nodes"
                  />
                  <select
                    v-model="architectureKindFilter"
                    aria-label="Filter architecture node type"
                  >
                    <option value="ALL">All types</option>
                    <option value="PROJECT">Projects</option>
                    <option value="FILE">Files</option>
                    <option value="FUNCTION">Functions</option>
                    <option value="API">Supported APIs</option>
                  </select>
                  <button
                    type="button"
                    class="secondary-action"
                    @click="architectureZoom = Math.min(1.5, architectureZoom + 0.1)"
                  >
                    Zoom in
                  </button>
                  <button
                    type="button"
                    class="secondary-action"
                    @click="architectureZoom = Math.max(0.7, architectureZoom - 0.1)"
                  >
                    Zoom out
                  </button>
                  <button type="button" class="secondary-action" @click="resetArchitectureView">
                    Reset view
                  </button>
                  <button
                    type="button"
                    class="secondary-action"
                    :disabled="!architectureSelectedNodeId"
                    @click="expandArchitectureNode"
                  >
                    Expand one hop
                  </button>
                </div>
              </div>
              <p class="architecture-note">
                Static, read-only projection. Nodes and relationships carry the authorized snapshot
                and relative source provenance; runtime behavior is not established.
              </p>
              <div v-if="architectureProjection" class="architecture-layout">
                <div
                  class="architecture-canvas"
                  role="img"
                  aria-label="Interactive architecture graph"
                >
                  <div
                    class="architecture-graph-viewport"
                    :style="{
                      transform: `translate(${architecturePan.x}px, ${architecturePan.y}px) scale(${architectureZoom})`,
                    }"
                  >
                    <svg class="architecture-edges" viewBox="0 0 720 250" aria-hidden="true">
                      <line
                        v-for="edge in visibleArchitectureEdges"
                        :key="edge.id"
                        x1="40"
                        y1="24"
                        x2="680"
                        y2="24"
                        :class="`edge-${edge.kind.toLowerCase()}`"
                      />
                    </svg>
                    <div class="architecture-node-list">
                      <button
                        v-for="(node, index) in visibleArchitectureNodes"
                        :key="node.id"
                        type="button"
                        class="architecture-node"
                        :class="{ selected: architectureSelectedNodeId === node.id }"
                        :style="{ '--node-index': index }"
                        :aria-label="`${node.kind}: ${node.label}`"
                        @click="selectArchitectureNode(node)"
                      >
                        <span class="architecture-node-kind">{{ node.kind }}</span>
                        <strong>{{ node.label }}</strong>
                        <small>{{ node.evidenceState.replaceAll('_', ' ') }}</small>
                      </button>
                    </div>
                  </div>
                </div>
                <div class="architecture-table-wrap">
                  <table class="architecture-table">
                    <caption>
                      Accessible architecture evidence table
                    </caption>
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Evidence</th>
                        <th>Source</th>
                        <th>State</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="node in visibleArchitectureNodes"
                        :key="`table-${node.id}`"
                        tabindex="0"
                        @click="selectArchitectureNode(node)"
                        @keydown.enter="selectArchitectureNode(node)"
                      >
                        <td>{{ node.kind }}</td>
                        <td>{{ node.label }}</td>
                        <td>
                          {{ node.location?.relativePath ?? 'Project metadata'
                          }}<span v-if="node.location"
                            >:{{ node.location.startLine }}:{{ node.location.startColumn }}</span
                          >
                        </td>
                        <td>{{ node.evidenceState.replaceAll('_', ' ') }}</td>
                      </tr>
                    </tbody>
                  </table>
                  <p v-if="!visibleArchitectureNodes.length" class="analysis-empty-state">
                    <strong>No architecture evidence matches.</strong
                    ><span
                      >Change the filter or authorize a compatible source-analysis snapshot.</span
                    >
                  </p>
                </div>
              </div>
              <div v-else class="analysis-empty-state">
                <strong>Architecture projection unavailable.</strong
                ><span
                  >No graph is fabricated when authorization, revision or source evidence is
                  unavailable.</span
                >
              </div>
            </section>
            <div
              class="structure-main"
              :class="{ 'has-limitation': selectedStructure.limitReached }"
            >
              <p v-if="selectedStructure.limitReached" class="structure-limitation" role="status">
                Coverage is partial: {{ selectedStructure.limitReached }}. Entries beyond the
                configured depth are not shown.
              </p>
              <div v-if="!selectedStructure.entries.length" class="structure-empty">
                <strong>No structure entries available.</strong>
                <span v-if="selectedStructure.status === 'FAILED'"
                  >The structure could not be read safely.</span
                >
                <span v-else>This project is empty or the result was cancelled.</span>
              </div>
              <div v-else class="structure-content">
                <section v-if="activeCoverage" class="coverage-disclosure" aria-label="Coverage">
                  <div class="coverage-bar">
                    <span v-if="emptySourceScope">Coverage · No eligible source files</span>
                    <span v-else>
                      Coverage · {{ activeCoverage.state.replaceAll('_', ' ').toLowerCase() }} ·
                      {{ activeCoverage.counts.parsedInputs }}/{{
                        activeCoverage.counts.eligibleSourceFiles
                      }}
                      source files
                    </span>
                    <button
                      type="button"
                      class="coverage-toggle"
                      :aria-expanded="coverageDetailsOpen"
                      aria-controls="coverage-details"
                      :aria-label="
                        coverageDetailsOpen ? 'Hide coverage details' : 'Show coverage details'
                      "
                      @click="coverageDetailsOpen = !coverageDetailsOpen"
                    >
                      <svg
                        class="coverage-chevron"
                        viewBox="0 0 16 16"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path v-if="coverageDetailsOpen" d="m3 10 5-5 5 5" />
                        <path v-else d="m3 6 5 5 5-5" />
                      </svg>
                      {{ coverageDetailsOpen ? 'Hide details' : 'Click to see' }}
                    </button>
                  </div>
                  <div
                    v-if="coverageDetailsOpen"
                    id="coverage-details"
                    class="coverage-details"
                    role="status"
                  >
                    <div class="coverage-summary">
                      <span
                        >Observed entries (root included):
                        {{ activeCoverage.counts.observedStructureEntries }}</span
                      >
                      <span>Acquired: {{ activeCoverage.counts.acquiredInputs }}</span>
                      <span>Parsed: {{ activeCoverage.counts.parsedInputs }}</span>
                      <span>Excluded: {{ activeCoverage.counts.excludedByPolicy }}</span>
                      <span>Unsupported: {{ activeCoverage.counts.unsupportedPatternCount }}</span>
                      <span v-if="activeCoverage.counts.unobservedInputs !== null">
                        Unobserved: {{ activeCoverage.counts.unobservedInputs }}</span
                      >
                      <span v-if="activeCoverage.ratio">
                        {{ activeCoverage.ratio.percent }}% within
                        {{ activeCoverage.ratio.scope }}</span
                      >
                    </div>
                    <ul
                      v-if="activeCoverage.diagnostics.length"
                      class="coverage-diagnostics"
                      aria-label="Coverage diagnostics"
                    >
                      <li v-for="diagnostic in activeCoverage.diagnostics" :key="diagnostic.id">
                        <strong>{{ diagnostic.code }}</strong>
                        <span>{{ diagnostic.message }}</span>
                        <small v-if="diagnostic.relativeSourcePath">
                          · {{ diagnostic.relativeSourcePath }}</small
                        >
                      </li>
                    </ul>
                  </div>
                </section>
                <div v-if="structureTab === 'structure'" class="structure-tab-toolbar">
                  <label class="structure-depth-control">
                    <span>Discovery depth</span>
                    <select v-model.number="structureDepthLimit" aria-label="Discovery depth">
                      <option :value="4">4 · Quick</option>
                      <option :value="8">8 · Standard</option>
                      <option :value="12">12 · Deep</option>
                    </select>
                  </label>
                  <button type="button" class="secondary-action" @click="collapseAllStructure">
                    Collapse all
                  </button>
                  <button type="button" class="secondary-action" @click="expandAllStructure">
                    Expand all
                  </button>
                  <button
                    type="button"
                    class="primary-action"
                    :disabled="isObserving"
                    @click="discoverStructure(selectedProject, false)"
                  >
                    {{ isObserving ? 'Refreshing…' : 'Refresh structure' }}
                  </button>
                </div>
                <section
                  v-if="structureTab === 'symbols'"
                  class="symbol-panel"
                  aria-label="Symbol explorer"
                >
                  <div class="symbol-panel-header">
                    <div>
                      <strong>Symbols</strong>
                      <span v-if="symbolAnalysis"> · {{ symbolAnalysis.status }}</span>
                      <span v-else> · explicit source-analysis authorization required</span>
                    </div>
                    <div class="symbol-filters">
                      <input
                        v-model="symbolSearch"
                        aria-label="Search symbols"
                        placeholder="Search symbols"
                      />
                      <select v-model="symbolKindFilter" aria-label="Filter symbol kind">
                        <option value="ALL">All kinds</option>
                        <option value="FUNCTION">Functions</option>
                        <option value="CLASS">Classes</option>
                        <option value="METHOD">Methods</option>
                      </select>
                      <label class="compact-toggle">
                        <input v-model="symbolGroupByFile" type="checkbox" />
                        Group by source file
                      </label>
                      <button
                        type="button"
                        class="secondary-action"
                        @click="
                          symbolSearch = '';
                          symbolKindFilter = 'ALL';
                        "
                      >
                        Clear filters
                      </button>
                      <button
                        type="button"
                        class="primary-action"
                        :disabled="isAnalyzingSymbols"
                        @click="analyzeSymbols(selectedProject)"
                      >
                        {{
                          isAnalyzingSymbols
                            ? 'Analyzing…'
                            : symbolAnalysis
                              ? 'Reanalyze'
                              : 'Analyze symbols'
                        }}
                      </button>
                    </div>
                  </div>
                  <p class="symbol-description">
                    Discover functions, classes and methods with their source locations.
                  </p>
                  <p v-if="symbolAnalysis" class="symbol-summary">
                    {{ symbolCounts.functions }} functions · {{ symbolCounts.classes }} classes ·
                    {{ symbolCounts.methods }} methods · {{ symbolCounts.total }} total ·
                    {{ symbolAnalysis.analyzedEntryCount ?? symbolAnalysis.files.length }} analyzed
                    · {{ symbolAnalysis.rejectedEntries?.length ?? 0 }} rejected
                  </p>
                  <p v-if="isAnalyzingSymbols" class="inspector-note" role="status">
                    Acquiring authorized source bytes and parsing syntax…
                  </p>
                  <p v-if="symbolAnalysis?.status === 'BLOCKED'" class="inspector-note">
                    Source analysis is unavailable until a secure native source boundary is
                    available.
                  </p>
                  <p v-else-if="symbolAnalysis?.diagnostics.length" class="inspector-note">
                    {{ symbolAnalysis.diagnostics.join(', ') }}
                  </p>
                  <ul v-if="symbolAnalysis?.rejectedEntries?.length" class="symbol-rejections">
                    <li v-for="entry in symbolAnalysis.rejectedEntries" :key="entry.entryId">
                      Skipped {{ entry.relativePath }} · {{ entry.reason }}
                    </li>
                  </ul>
                  <div
                    v-if="symbolAnalysis && !emptySourceScope"
                    class="symbol-table"
                    role="table"
                    aria-label="Symbols"
                  >
                    <div class="symbol-table-head" role="row">
                      <span role="columnheader">Name</span>
                      <span role="columnheader">Kind</span>
                      <span role="columnheader">Relative file</span>
                      <span role="columnheader">Location</span>
                    </div>
                    <div class="symbol-list">
                      <template v-if="!symbolGroupByFile">
                        <button
                          v-for="symbol in pagedSymbols"
                          :key="symbol.symbolId"
                          type="button"
                          class="symbol-row"
                          :class="{ selected: selectedSymbol?.symbolId === symbol.symbolId }"
                          :title="`${symbol.name} · ${symbol.relativePath}`"
                          @click="selectSymbol(symbol)"
                        >
                          <strong class="symbol-cell symbol-name">{{ symbol.name }}</strong>
                          <span class="symbol-cell">{{ symbol.kind }}</span>
                          <span class="symbol-cell symbol-file">{{ symbol.relativePath }}</span>
                          <span class="symbol-cell"
                            >{{ symbol.span.startLine }}:{{ symbol.span.startColumn }}</span
                          >
                        </button>
                      </template>
                      <template v-else>
                        <section
                          v-for="group in symbolGroups"
                          :key="group.path"
                          class="symbol-file-group"
                        >
                          <h3 class="symbol-file-group-title" :title="group.path">
                            {{ group.path }} · {{ group.symbols.length }} symbols
                          </h3>
                          <button
                            v-for="symbol in pageItems(group.symbols, groupPage(group.path))"
                            :key="symbol.symbolId"
                            type="button"
                            class="symbol-row"
                            :class="{ selected: selectedSymbol?.symbolId === symbol.symbolId }"
                            :title="`${symbol.name} · ${group.path}`"
                            @click="selectSymbol(symbol)"
                          >
                            <strong class="symbol-cell symbol-name">{{ symbol.name }}</strong>
                            <span class="symbol-cell">{{ symbol.kind }}</span>
                            <span class="symbol-cell symbol-file">{{ group.path }}</span>
                            <span class="symbol-cell"
                              >{{ symbol.span.startLine }}:{{ symbol.span.startColumn }}</span
                            >
                          </button>
                          <div
                            v-if="totalEvidencePages(group.symbols.length) > 1"
                            class="evidence-pagination"
                          >
                            <button
                              type="button"
                              class="secondary-action"
                              :disabled="groupPage(group.path) <= 1"
                              @click="
                                selectGroupPage(
                                  group.path,
                                  groupPage(group.path) - 1,
                                  group.symbols.length,
                                )
                              "
                            >
                              Previous
                            </button>
                            <span>
                              {{ evidenceRangeLabel(group.symbols.length, groupPage(group.path)) }}
                              · Page {{ groupPage(group.path) }} of
                              {{ totalEvidencePages(group.symbols.length) }}
                            </span>
                            <button
                              type="button"
                              class="secondary-action"
                              :disabled="
                                groupPage(group.path) >= totalEvidencePages(group.symbols.length)
                              "
                              @click="
                                selectGroupPage(
                                  group.path,
                                  groupPage(group.path) + 1,
                                  group.symbols.length,
                                )
                              "
                            >
                              Next
                            </button>
                          </div>
                        </section>
                      </template>
                      <p v-if="!visibleSymbols.length" class="inspector-note">
                        No matching symbols.
                      </p>
                    </div>
                    <p v-if="!symbolGroupByFile" class="symbol-match-count" role="status">
                      {{ evidenceRangeLabel(visibleSymbols.length, symbolPage) }} ·
                      {{ symbolCounts.total }} total analyzed symbols
                    </p>
                    <p v-else class="symbol-match-count" role="status">
                      {{ symbolGroups.length }} file groups · {{ visibleSymbols.length }} total
                      analyzed symbols
                    </p>
                    <div
                      v-if="!symbolGroupByFile"
                      class="evidence-pagination"
                      aria-label="Symbol pagination"
                    >
                      <label
                        >Rows
                        <select v-model.number="evidencePageSize">
                          <option :value="25">25</option>
                          <option :value="50">50</option>
                          <option :value="100">100</option>
                        </select></label
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="symbolPage <= 1"
                        @click="selectEvidencePage('symbols', symbolPage - 1)"
                      >
                        Previous
                      </button>
                      <span
                        >Page {{ symbolPage }} of
                        {{ totalEvidencePages(visibleSymbols.length) }}</span
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="symbolPage >= totalEvidencePages(visibleSymbols.length)"
                        @click="selectEvidencePage('symbols', symbolPage + 1)"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                  <div
                    v-else-if="symbolAnalysis && emptySourceScope"
                    class="analysis-empty-state"
                    role="status"
                  >
                    <strong>No source files to analyze</strong>
                    <span>No eligible source files within the current authorized scope.</span>
                  </div>
                  <p v-else class="inspector-note">No symbol evidence loaded.</p>
                </section>
                <section
                  v-else-if="structureTab === 'dependencies'"
                  class="dependency-panel"
                  aria-label="Dependency explorer"
                >
                  <div class="symbol-panel-header">
                    <div>
                      <strong>Dependencies</strong>
                      <span v-if="dependencyAnalysis"> · {{ dependencyAnalysis.status }}</span>
                      <span v-else> · explicit source-analysis authorization required</span>
                    </div>
                    <div class="symbol-filters">
                      <input
                        v-model="dependencySearch"
                        aria-label="Search dependencies"
                        placeholder="Search dependencies"
                      />
                      <button
                        type="button"
                        class="primary-action"
                        :disabled="isAnalyzingDependencies"
                        @click="analyzeDependencies(selectedProject)"
                      >
                        {{
                          isAnalyzingDependencies
                            ? 'Analyzing…'
                            : dependencyAnalysis
                              ? 'Reanalyze'
                              : 'Analyze dependencies'
                        }}
                      </button>
                    </div>
                  </div>
                  <p class="symbol-description">
                    Static imports, exports, package references and syntactic call-site evidence.
                  </p>
                  <p v-if="dependencyAnalysis" class="symbol-summary">
                    {{ dependencyAnalysis.internalRelationshipCount }} internal ·
                    {{ dependencyAnalysis.externalDependencyCount }} external ·
                    {{ dependencyAnalysis.unresolvedRelationshipCount }} unresolved ·
                    {{ visibleDependencies.length }} shown
                  </p>
                  <p v-if="isAnalyzingDependencies" class="inspector-note" role="status">
                    Acquiring authorized source bytes and resolving bounded snapshot paths…
                  </p>
                  <p v-if="dependencyAnalysis?.diagnostics.length" class="inspector-note">
                    {{ dependencyAnalysis.diagnostics.join(', ') }}
                  </p>
                  <details v-if="crossRepositoryEvidence.length" class="cross-project-evidence">
                    <summary>
                      Supported cross-project evidence ({{ crossRepositoryEvidence.length }})
                    </summary>
                    <div
                      v-for="evidence in crossRepositoryEvidence"
                      :key="evidence.id"
                      class="cross-project-row"
                    >
                      <strong>{{ evidence.packageIdentity }}</strong>
                      <span
                        >{{ evidence.sourceRelativePath }} → {{ evidence.targetProjectId }}</span
                      >
                      <span
                        >{{ evidence.status }} · {{ evidence.sourceRevision.slice(0, 12) }}… →
                        {{ evidence.targetRevision.slice(0, 12) }}…</span
                      >
                      <small
                        >Static package identity/dependency evidence only; runtime communication is
                        not verified.</small
                      >
                    </div>
                  </details>
                  <div
                    v-if="dependencyAnalysis && !emptySourceScope"
                    class="symbol-table"
                    role="table"
                    aria-label="Dependencies"
                  >
                    <div class="symbol-table-head dependency-table-head" role="row">
                      <span role="columnheader">Source</span>
                      <span role="columnheader">Type</span>
                      <span role="columnheader">Target</span>
                      <span role="columnheader">Status</span>
                    </div>
                    <div class="symbol-list">
                      <button
                        v-for="relationship in pagedDependencies"
                        :key="`${relationship.relativeSourcePath}:${relationship.sourceLocation.startOffset}:${relationship.relationshipType}:${relationship.dependencyTarget}`"
                        type="button"
                        class="symbol-row"
                        :class="{ selected: selectedDependency === relationship }"
                        :title="`${relationship.relativeSourcePath} → ${relationship.dependencyTarget}`"
                        @click="selectDependency(relationship)"
                      >
                        <span class="symbol-cell symbol-file">{{
                          relationship.relativeSourcePath
                        }}</span>
                        <span class="symbol-cell">{{ relationship.relationshipType }}</span>
                        <span class="symbol-cell symbol-file">
                          {{ relationship.resolvedTarget ?? relationship.dependencyTarget }}
                        </span>
                        <span class="symbol-cell">{{ relationship.resolutionStatus }}</span>
                      </button>
                      <p v-if="!visibleDependencies.length" class="inspector-note">
                        No matching dependency relationships.
                      </p>
                    </div>
                    <p class="symbol-match-count" role="status">
                      {{ evidenceRangeLabel(visibleDependencies.length, dependencyPage) }} ·
                      {{ dependencyAnalysis.relationships.length }} total analyzed relationships
                    </p>
                    <div class="evidence-pagination" aria-label="Dependency pagination">
                      <label
                        >Rows
                        <select v-model.number="evidencePageSize">
                          <option :value="25">25</option>
                          <option :value="50">50</option>
                          <option :value="100">100</option>
                        </select></label
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="dependencyPage <= 1"
                        @click="selectEvidencePage('dependencies', dependencyPage - 1)"
                      >
                        Previous
                      </button>
                      <span
                        >Page {{ dependencyPage }} of
                        {{ totalEvidencePages(visibleDependencies.length) }}</span
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="dependencyPage >= totalEvidencePages(visibleDependencies.length)"
                        @click="selectEvidencePage('dependencies', dependencyPage + 1)"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                  <div
                    v-else-if="dependencyAnalysis && emptySourceScope"
                    class="analysis-empty-state"
                    role="status"
                  >
                    <strong>No source files to analyze</strong>
                    <span>No eligible source files within the current authorized scope.</span>
                  </div>
                  <p v-else class="inspector-note">No dependency evidence loaded.</p>
                </section>
                <section
                  v-else-if="structureTab === 'application'"
                  class="symbol-panel application-panel"
                  aria-label="Application explorer"
                >
                  <div class="symbol-panel-header">
                    <div>
                      <strong>Application Discovery</strong>
                      <span v-if="applicationAnalysis"> · {{ applicationAnalysis.status }}</span>
                      <span v-else> · explicit source-analysis authorization required</span>
                    </div>
                    <div class="symbol-filters">
                      <input
                        v-model="applicationSearch"
                        aria-label="Search application evidence"
                        placeholder="Search routes, middleware, symbols"
                      />
                      <select
                        v-model="applicationKindFilter"
                        aria-label="Filter application evidence kind"
                      >
                        <option value="ALL">All kinds</option>
                        <option value="ROUTE">API Route</option>
                        <option value="MIDDLEWARE">Middleware</option>
                        <option value="CONTROLLER">Controller</option>
                        <option value="SERVICE">Service</option>
                        <option value="FRONTEND_COMPONENT">Frontend Component</option>
                        <option value="APPLICATION">Application</option>
                        <option value="ROUTER">Router</option>
                        <option value="MOUNT">Router Mount</option>
                      </select>
                      <select
                        v-model="applicationSourceFilter"
                        aria-label="Filter application source file"
                      >
                        <option value="ALL">All source files</option>
                        <option
                          v-for="path in [
                            ...new Set(applicationRows.map((row) => row.relativeSourcePath)),
                          ].sort()"
                          :key="path"
                          :value="path"
                        >
                          {{ path }}
                        </option>
                      </select>
                      <select v-model="applicationMethodFilter" aria-label="Filter HTTP method">
                        <option value="ALL">All methods</option>
                        <option
                          v-for="method in [
                            ...new Set(applicationRows.map((row) => row.method).filter(Boolean)),
                          ].sort()"
                          :key="method"
                          :value="method"
                        >
                          {{ method }}
                        </option>
                      </select>
                      <select v-model="applicationSort" aria-label="Sort application evidence">
                        <option value="SOURCE">Sort by source</option>
                        <option value="KIND">Sort by kind</option>
                        <option value="NAME">Sort by name</option>
                      </select>
                      <button
                        type="button"
                        class="secondary-action"
                        @click="
                          applicationSearch = '';
                          applicationKindFilter = 'ALL';
                          applicationSourceFilter = 'ALL';
                          applicationMethodFilter = 'ALL';
                          applicationSort = 'SOURCE';
                        "
                      >
                        Clear filters
                      </button>
                      <button
                        type="button"
                        class="primary-action"
                        :disabled="isAnalyzingApplication"
                        @click="analyzeApplication(selectedProject)"
                      >
                        {{
                          isAnalyzingApplication
                            ? 'Analyzing…'
                            : applicationAnalysis
                              ? 'Reanalyze'
                              : 'Analyze application'
                        }}
                      </button>
                    </div>
                  </div>
                  <p class="symbol-description">
                    Discovered items are based on supported source-code patterns; they do not prove
                    that the code has executed successfully.
                    <button
                      type="button"
                      class="help-icon"
                      :title="`${terminology['API endpoint'].what} ${terminology['API endpoint'].limitation}`"
                      aria-label="Explain API endpoint evidence"
                    >
                      ?
                    </button>
                  </p>
                  <p v-if="applicationAnalysis" class="symbol-summary">
                    {{ applicationAnalysis.routeRegistrationCount }} route registrations ·
                    {{ applicationAnalysis.uniqueEndpointCount }} unique endpoints ·
                    {{ applicationAnalysis.middlewareCount }} middleware ·
                    {{ applicationAnalysis.controllerCount }} controllers ·
                    {{ applicationAnalysis.serviceCount }} services ·
                    {{ applicationAnalysis.frontendComponentCount }} components
                  </p>
                  <p v-if="isAnalyzingApplication" class="inspector-note" role="status">
                    Acquiring authorized source bytes and classifying bounded application syntax…
                  </p>
                  <p v-if="applicationAnalysis?.diagnostics.length" class="inspector-note">
                    {{ applicationAnalysis.diagnostics.join(', ') }}
                  </p>
                  <div
                    v-if="applicationAnalysis && !emptySourceScope"
                    class="symbol-table"
                    role="table"
                    aria-label="Application evidence"
                  >
                    <div class="symbol-table-head application-table-head" role="row">
                      <span role="columnheader">Kind</span>
                      <span role="columnheader">Function / Name</span>
                      <span role="columnheader">HTTP Method</span>
                      <span role="columnheader">Route</span>
                      <span role="columnheader">Source</span>
                    </div>
                    <div class="symbol-list">
                      <button
                        v-for="row in pagedApplicationRows"
                        :key="row.id"
                        type="button"
                        class="symbol-row"
                        :class="{ selected: selectedApplication?.id === row.id }"
                        :title="`${row.kind} · ${applicationName(row)} · ${applicationRoute(row)} · ${row.relativeSourcePath}`"
                        @click="selectApplication(row)"
                      >
                        <span class="symbol-cell">{{ row.kind }}</span>
                        <strong class="symbol-cell symbol-name">{{ applicationName(row) }}</strong>
                        <span class="symbol-cell">{{ applicationMethod(row) }}</span>
                        <span class="symbol-cell symbol-file">{{ applicationRoute(row) }}</span>
                        <span class="symbol-cell symbol-file">{{ row.relativeSourcePath }}</span>
                      </button>
                      <p v-if="!visibleApplicationRows.length" class="inspector-note">
                        No matching application evidence.
                      </p>
                    </div>
                    <p class="symbol-match-count" role="status">
                      {{ evidenceRangeLabel(visibleApplicationRows.length, applicationPage) }} ·
                      {{ applicationRows.length }} total analyzed evidence items
                    </p>
                    <div class="evidence-pagination" aria-label="Application evidence pagination">
                      <label
                        >Rows
                        <select v-model.number="evidencePageSize">
                          <option :value="25">25</option>
                          <option :value="50">50</option>
                          <option :value="100">100</option>
                        </select></label
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="applicationPage <= 1"
                        @click="selectEvidencePage('application', applicationPage - 1)"
                      >
                        Previous
                      </button>
                      <span
                        >Page {{ applicationPage }} of
                        {{ totalEvidencePages(visibleApplicationRows.length) }}</span
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="
                          applicationPage >= totalEvidencePages(visibleApplicationRows.length)
                        "
                        @click="selectEvidencePage('application', applicationPage + 1)"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                  <div
                    v-else-if="applicationAnalysis && emptySourceScope"
                    class="analysis-empty-state"
                    role="status"
                  >
                    <strong>No source files to analyze</strong>
                    <span>No eligible source files within the current authorized scope.</span>
                  </div>
                  <p v-else class="inspector-note">No application evidence loaded.</p>
                </section>
                <section
                  v-else-if="structureTab === 'configuration'"
                  class="symbol-panel application-panel data-panel"
                  aria-label="Configuration and rules explorer"
                >
                  <div class="symbol-panel-header">
                    <div>
                      <strong>Configuration &amp; Rules</strong>
                      <span v-if="configurationRulesAnalysis">
                        · {{ configurationRulesAnalysis.status }}</span
                      >
                      <span v-else> · explicit source-analysis authorization required</span>
                    </div>
                    <div class="symbol-filters">
                      <input
                        v-model="configurationRulesSearch"
                        aria-label="Search configuration and rules evidence"
                        placeholder="Search evidence"
                      />
                      <select
                        v-model="configurationRulesCategory"
                        aria-label="Filter configuration and rules category"
                      >
                        <option value="ALL">All categories</option>
                        <option value="CONFIGURATION">Configuration and environment</option>
                        <option value="RULES">Business-rule candidates</option>
                        <option value="RUNTIME">Runtime dependencies</option>
                      </select>
                      <button
                        type="button"
                        class="secondary-action"
                        @click="
                          configurationRulesSearch = '';
                          configurationRulesCategory = 'ALL';
                        "
                      >
                        Clear filters
                      </button>
                      <button
                        type="button"
                        class="primary-action"
                        :disabled="isAnalyzingConfigurationRules"
                        @click="analyzeConfigurationRules(selectedProject)"
                      >
                        {{
                          isAnalyzingConfigurationRules
                            ? 'Analyzing…'
                            : configurationRulesAnalysis
                              ? 'Reanalyze'
                              : 'Analyze configuration & rules'
                        }}
                      </button>
                    </div>
                  </div>
                  <p class="symbol-description">
                    Static references and bounded rule candidates only. Values, business meaning and
                    runtime execution are not established.
                  </p>
                  <p v-if="configurationRulesAnalysis" class="symbol-summary">
                    {{ configurationRulesAnalysis.counts.environmentReferences ?? 0 }} environment
                    references ·
                    {{ configurationRulesAnalysis.counts.configurationDeclarations ?? 0 }}
                    configuration declarations ·
                    {{ configurationRulesAnalysis.counts.businessRuleCandidates ?? 0 }} rule
                    candidates ·
                    {{ configurationRulesAnalysis.counts.runtimeDependencyPlaceholders ?? 0 }}
                    runtime placeholders
                  </p>
                  <div
                    v-if="configurationRulesAnalysis?.unsupportedPatterns.length"
                    class="inspector-note"
                  >
                    <details>
                      <summary>Unsupported patterns</summary>
                      <span>{{ configurationRulesAnalysis.unsupportedPatterns.join(', ') }}</span>
                    </details>
                  </div>
                  <p v-if="isAnalyzingConfigurationRules" class="inspector-note" role="status">
                    Acquiring authorized source bytes and classifying bounded configuration and rule
                    syntax…
                  </p>
                  <p v-if="configurationRulesAnalysis?.diagnostics.length" class="inspector-note">
                    {{ configurationRulesAnalysis.diagnostics.join(', ') }}
                  </p>
                  <div
                    v-if="configurationRulesAnalysis && !emptySourceScope"
                    class="symbol-table"
                    role="table"
                    aria-label="Configuration and rules evidence"
                  >
                    <div class="symbol-table-head application-table-head" role="row">
                      <span role="columnheader">Category</span>
                      <span role="columnheader">Candidate</span>
                      <span role="columnheader">Observation</span>
                      <span role="columnheader">Source</span>
                    </div>
                    <div class="symbol-list">
                      <button
                        v-for="row in pageItems(visibleConfigurationRows, configurationPage)"
                        :key="row.id"
                        type="button"
                        class="symbol-row"
                        :class="{ selected: selectedConfigurationEvidence?.id === row.id }"
                        :title="`${row.label} · ${row.relativeSourcePath}`"
                        @click="selectConfigurationEvidence(row)"
                      >
                        <span class="symbol-cell">{{ row.category }}</span>
                        <strong class="symbol-cell symbol-name">{{ row.label }}</strong>
                        <span class="symbol-cell">{{ configurationEvidenceObservation(row) }}</span>
                        <span class="symbol-cell symbol-file">{{ row.relativeSourcePath }}</span>
                      </button>
                      <p v-if="!visibleConfigurationRows.length" class="inspector-note">
                        No matching configuration, rule or runtime-dependency evidence.
                      </p>
                    </div>
                    <p class="symbol-match-count" role="status">
                      {{ evidenceRangeLabel(visibleConfigurationRows.length, configurationPage) }} ·
                      {{ configurationRows.length }} total analyzed evidence items
                    </p>
                    <div
                      class="evidence-pagination"
                      aria-label="Configuration and rules pagination"
                    >
                      <label
                        >Rows
                        <select v-model.number="evidencePageSize">
                          <option :value="25">25</option>
                          <option :value="50">50</option>
                          <option :value="100">100</option>
                        </select></label
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="configurationPage <= 1"
                        @click="selectEvidencePage('configuration', configurationPage - 1)"
                      >
                        Previous
                      </button>
                      <span
                        >Page {{ configurationPage }} of
                        {{ totalEvidencePages(visibleConfigurationRows.length) }}</span
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="
                          configurationPage >= totalEvidencePages(visibleConfigurationRows.length)
                        "
                        @click="selectEvidencePage('configuration', configurationPage + 1)"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                  <div
                    v-else-if="configurationRulesAnalysis && emptySourceScope"
                    class="analysis-empty-state"
                    role="status"
                  >
                    <strong>No source files to analyze</strong>
                    <span>No eligible source files within the current authorized scope.</span>
                  </div>
                  <p v-else class="inspector-note">No configuration and rules evidence loaded.</p>
                </section>
                <section
                  v-else-if="structureTab === 'data'"
                  class="symbol-panel application-panel data-panel"
                  aria-label="Data and boundaries explorer"
                >
                  <div class="symbol-panel-header">
                    <div>
                      <strong>Data &amp; Boundaries</strong>
                      <span v-if="dataBoundariesAnalysis">
                        · {{ dataBoundariesAnalysis.status }}</span
                      >
                      <span v-else> · explicit source-analysis authorization required</span>
                    </div>
                    <div class="symbol-filters">
                      <input
                        v-model="dataBoundariesSearch"
                        aria-label="Search data and boundaries evidence"
                        placeholder="Search evidence"
                      />
                      <select
                        v-model="dataBoundariesKindFilter"
                        aria-label="Filter boundary evidence kind"
                      >
                        <option value="ALL">All categories</option>
                        <option
                          v-for="(label, kind) in dataBoundaryKindLabels"
                          :key="kind"
                          :value="kind"
                        >
                          {{ label }}
                        </option>
                      </select>
                      <button
                        type="button"
                        class="secondary-action"
                        @click="
                          dataBoundariesSearch = '';
                          dataBoundariesKindFilter = 'ALL';
                        "
                      >
                        Clear filters
                      </button>
                      <button
                        type="button"
                        class="primary-action"
                        :disabled="isAnalyzingDataBoundaries"
                        @click="analyzeDataBoundaries(selectedProject)"
                      >
                        {{
                          isAnalyzingDataBoundaries
                            ? 'Analyzing…'
                            : dataBoundariesAnalysis
                              ? 'Reanalyze'
                              : 'Analyze data & boundaries'
                        }}
                      </button>
                    </div>
                  </div>
                  <p class="symbol-description">
                    Static evidence for data access, security boundaries, jobs, events and external
                    integrations.
                  </p>
                  <p v-if="dataBoundariesAnalysis" class="symbol-summary">
                    {{ dataBoundariesAnalysis.counts.databaseLibraryReferences ?? 0 }} database
                    libraries · {{ dataBoundariesAnalysis.counts.databaseSchemas ?? 0 }} schemas ·
                    {{ dataBoundariesAnalysis.counts.databaseModels ?? 0 }} models ·
                    {{ dataBoundariesAnalysis.counts.databaseRelationships ?? 0 }} relationships ·
                    {{ dataBoundariesAnalysis.counts.databaseOperations ?? 0 }} data operations ·
                    {{ dataBoundariesAnalysis.counts.authenticationLibraryReferences ?? 0 }} auth
                    libraries ·
                    {{ dataBoundariesAnalysis.counts.authentication ?? 0 }} authentication ·
                    {{ dataBoundariesAnalysis.counts.authorization ?? 0 }} authorization ·
                    {{ dataBoundariesAnalysis.counts.asyncFunctions ?? 0 }} async functions ·
                    {{ dataBoundariesAnalysis.counts.awaitExpressions ?? 0 }} awaits ·
                    {{ dataBoundariesAnalysis.counts.jobs ?? 0 }} jobs ·
                    {{ dataBoundariesAnalysis.counts.events ?? 0 }} events ·
                    {{ dataBoundariesAnalysis.counts.externalIntegrationLibraryReferences ?? 0 }}
                    external libraries ·
                    {{ dataBoundariesAnalysis.counts.externalIntegrations ?? 0 }} integrations ·
                    {{ visibleDataBoundaries.length }} discovered
                  </p>
                  <p v-if="isAnalyzingDataBoundaries" class="inspector-note" role="status">
                    Acquiring authorized source bytes and classifying bounded static evidence…
                  </p>
                  <p v-if="dataBoundariesAnalysis?.diagnostics.length" class="inspector-note">
                    {{ dataBoundariesAnalysis.diagnostics.join(', ') }}
                  </p>
                  <div
                    v-if="dataBoundariesAnalysis && !emptySourceScope"
                    class="symbol-table"
                    role="table"
                    aria-label="Data and boundaries evidence"
                  >
                    <div class="symbol-table-head data-table-head" role="row">
                      <span role="columnheader">Kind</span>
                      <span role="columnheader">Name / Operation</span>
                      <span role="columnheader">Source</span>
                      <span role="columnheader">Location</span>
                    </div>
                    <div class="symbol-list">
                      <button
                        v-for="item in pagedDataBoundaries"
                        :key="item.id"
                        type="button"
                        class="symbol-row"
                        :class="{ selected: selectedDataBoundary?.id === item.id }"
                        :title="`${dataBoundaryKindLabel(item.evidenceKind)} · ${item.relativeSourcePath}`"
                        @click="selectDataBoundary(item)"
                      >
                        <span class="symbol-cell">{{
                          dataBoundaryKindLabel(item.evidenceKind)
                        }}</span>
                        <strong class="symbol-cell symbol-name">{{
                          dataBoundaryDisplayName(item)
                        }}</strong>
                        <span class="symbol-cell symbol-file">{{ item.relativeSourcePath }}</span>
                        <span class="symbol-cell"
                          >{{ item.sourceLocation.startLine }}:{{
                            item.sourceLocation.startColumn
                          }}</span
                        >
                      </button>
                      <p v-if="!visibleDataBoundaries.length" class="inspector-note">
                        No matching boundary evidence.
                      </p>
                    </div>
                    <p class="symbol-match-count" role="status">
                      {{ evidenceRangeLabel(visibleDataBoundaries.length, dataBoundariesPage) }} ·
                      {{ dataBoundariesAnalysis.evidence.length }} total analyzed evidence items
                    </p>
                    <div class="evidence-pagination" aria-label="Data and boundaries pagination">
                      <label
                        >Rows
                        <select v-model.number="evidencePageSize">
                          <option :value="25">25</option>
                          <option :value="50">50</option>
                          <option :value="100">100</option>
                        </select></label
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="dataBoundariesPage <= 1"
                        @click="selectEvidencePage('data', dataBoundariesPage - 1)"
                      >
                        Previous
                      </button>
                      <span
                        >Page {{ dataBoundariesPage }} of
                        {{ totalEvidencePages(visibleDataBoundaries.length) }}</span
                      >
                      <button
                        type="button"
                        class="secondary-action"
                        :disabled="
                          dataBoundariesPage >= totalEvidencePages(visibleDataBoundaries.length)
                        "
                        @click="selectEvidencePage('data', dataBoundariesPage + 1)"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                  <div
                    v-else-if="dataBoundariesAnalysis && emptySourceScope"
                    class="analysis-empty-state"
                    role="status"
                  >
                    <strong>No source files to analyze</strong>
                    <span>No eligible source files within the current authorized scope.</span>
                  </div>
                  <p v-else class="inspector-note">No data and boundaries evidence loaded.</p>
                </section>
                <div v-else class="structure-tree-panel" aria-label="Project structure tree">
                  <div
                    v-for="entry in visibleStructureEntries"
                    :key="entry.entryId"
                    class="structure-row"
                    :class="{ selected: selectedStructureEntryId === entry.entryId }"
                    :style="{ paddingLeft: `${12 + structureDepth(entry.relativePath) * 18}px` }"
                    :title="entry.relativePath || selectedProject.name"
                    tabindex="0"
                    role="button"
                    @click="selectStructureEntry(entry.entryId)"
                    @keydown.enter="selectStructureEntry(entry.entryId)"
                    @keydown.space.prevent="selectStructureEntry(entry.entryId)"
                  >
                    <button
                      v-if="entry.kind === 'DIRECTORY'"
                      type="button"
                      class="structure-chevron"
                      :aria-label="`${expandedStructurePaths.has(entry.relativePath) ? 'Collapse' : 'Expand'} ${structureBasename(entry.relativePath)}`"
                      :aria-expanded="expandedStructurePaths.has(entry.relativePath)"
                      @click.stop="toggleStructurePath(entry.relativePath)"
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path
                          d="M5 3.5 9.5 8 5 12.5"
                          :transform="
                            expandedStructurePaths.has(entry.relativePath)
                              ? 'rotate(90 8 8)'
                              : undefined
                          "
                        />
                      </svg>
                    </button>
                    <span v-else class="structure-chevron-spacer" aria-hidden="true"></span>
                    <svg class="structure-entry-icon" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        v-if="entry.kind === 'DIRECTORY'"
                        d="M3.5 7.5h6l1.7 2H20a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1v-9.5a1 1 0 0 1 1-1Z"
                        :class="{ open: expandedStructurePaths.has(entry.relativePath) }"
                      />
                      <path v-else d="M6 3.5h8l4 4v13H6a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Zm8 0v4h4" />
                    </svg>
                    <span class="structure-entry-name">{{
                      structureBasename(entry.relativePath)
                    }}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </template>
        <template v-else-if="activeModuleId !== '01'">
          <section class="module-page" aria-labelledby="module-page-title">
            <div class="module-page-toolbar">
              <button type="button" class="secondary-action" @click="returnToWorkspace">
                ← Workspace
              </button>
              <span class="module-status-badge" :class="activeModule?.status.toLowerCase()">
                {{ activeModule?.status }}
              </span>
            </div>
            <p class="eyebrow">MODULE {{ activeModule?.id }}</p>
            <h1 id="module-page-title">{{ activeModule?.title }}</h1>
            <p class="module-description">{{ activeModule?.description }}</p>
            <dl class="module-metadata">
              <dt>Status</dt>
              <dd>{{ activeModule?.status }}</dd>
              <dt>Planned phase</dt>
              <dd>Phase {{ activeModule?.phase }}</dd>
              <dt>Requirements</dt>
              <dd>{{ activeModule?.requirementCount }}</dd>
              <dt>Group</dt>
              <dd>{{ activeModule?.group }}</dd>
            </dl>
            <p class="module-honesty">
              Catalogue metadata is available. This page does not claim that planned product
              functionality is operational.
            </p>
          </section>
        </template>
        <template v-else-if="!workspaceState.registeredProjectCount">
          <header class="workspace-header empty-header">
            <img class="welcome-logo" src="/branding/devatlas-logo.png" alt="DevAtlas AI logo" />
            <p class="eyebrow">WELCOME</p>
            <h1>DevAtlas AI</h1>
            <p class="tagline">Don't just read your code. See it execute.</p>
          </header>
          <div class="project-content">
            <div class="welcome">
              <h2>Connect your first project</h2>
              <p>
                Select a local folder to register a read-only session grant. DevAtlas will not index
                source files or attach a runtime session in this increment.
              </p>
              <form class="connect-form" @submit.prevent="connectProject">
                <label>Workspace name<input v-model="workspaceName" maxlength="120" /></label>
                <label
                  >Project name <span>(optional)</span><input v-model="projectName" maxlength="120"
                /></label>
                <label
                  >Project role<select v-model="projectRole">
                    <option value="OTHER">Other</option>
                    <option value="FRONTEND">Frontend</option>
                    <option value="BACKEND">Backend</option>
                    <option value="FULL_STACK">Full-stack</option>
                  </select></label
                >
                <button
                  class="primary-action"
                  type="submit"
                  :disabled="isConnecting || !desktopAvailable"
                >
                  {{ isConnecting ? 'Waiting for folder…' : 'Connect local folder' }}
                </button>
              </form>
            </div>
          </div>
        </template>
        <template v-else>
          <div class="registered-workspace">
            <header class="workspace-header registered-header">
              <div class="registered-header-copy">
                <p class="eyebrow">WORKSPACE</p>
                <h1>{{ workspaceState.workspace?.name ?? 'Local workspace' }}</h1>
                <p class="session-note">Saved workspace · Session-based read-only access</p>
              </div>
              <div class="registered-header-controls">
                <div class="project-counts" aria-label="Project counts">
                  <strong
                    >{{ workspaceState.registeredProjectCount }} registered ·
                    {{ activeProjectCount }} active</strong
                  >
                </div>
                <div class="workspace-actions">
                  <input
                    v-model="projectSearch"
                    class="project-search"
                    type="search"
                    aria-label="Search registered projects by name"
                    placeholder="Search projects"
                  />
                  <div
                    v-if="projectPage.filtered.length > pageSize"
                    class="pagination"
                    aria-label="Project pagination"
                  >
                    <span
                      >Showing {{ showingStart }}–{{ showingEnd }} of
                      {{ projectPage.filtered.length }}</span
                    >
                    <div class="pagination-controls">
                      <button
                        type="button"
                        :disabled="currentPage === 1"
                        @click="changePage(currentPage - 1)"
                      >
                        Previous
                      </button>
                      <span>Page {{ currentPage }} of {{ totalPages }}</span>
                      <label class="page-jump-label"
                        >Go to page
                        <input
                          v-model.number="projectPageJump"
                          type="number"
                          min="1"
                          :max="totalPages"
                          aria-label="Go to project page"
                          @keyup.enter="changePage(projectPageJump)"
                      /></label>
                      <button type="button" @click="changePage(projectPageJump)">Go</button>
                      <button
                        type="button"
                        :disabled="currentPage === totalPages"
                        @click="changePage(currentPage + 1)"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                  <button
                    class="primary-action add-project-action"
                    type="button"
                    @click="beginAddProject"
                  >
                    Add project
                  </button>
                </div>
              </div>
            </header>
            <section class="project-list-section" aria-labelledby="registered-projects-title">
              <div class="section-heading">
                <div>
                  <h2 id="registered-projects-title">Registered projects</h2>
                </div>
              </div>
              <div class="project-list-scroll">
                <div class="project-list" aria-label="Registered projects">
                  <article
                    v-for="project in visibleProjects"
                    :key="project.projectId"
                    class="project-card"
                  >
                    <div class="project-card-details">
                      <strong>{{ project.name }}</strong>
                      <span
                        class="project-status"
                        :class="project.sessionState === 'ACTIVE' ? 'connected' : 'disconnected'"
                      >
                        <i aria-hidden="true"></i>
                        {{ project.sessionState === 'ACTIVE' ? 'Connected' : 'Disconnected' }}
                      </span>
                      <span
                        >{{ project.role.replace('_', ' ') }} ·
                        {{
                          project.sessionState === 'ACTIVE'
                            ? 'Read-only grant active'
                            : 'Grant revoked'
                        }}</span
                      >
                    </div>
                    <div v-if="project.sessionState === 'ACTIVE'" class="project-actions">
                      <button type="button" @click="observeProject(project)">
                        {{
                          isObserving && selectedProject?.projectId === project.projectId
                            ? 'Observing…'
                            : 'Observe'
                        }}
                      </button>
                      <button type="button" @click="discoverStructure(project)">Structure</button>
                      <button type="button" @click="disconnectProject(project)">Disconnect</button>
                    </div>
                    <div v-else class="project-actions">
                      <button type="button" @click="reconnectProject(project)">Reconnect</button>
                      <button type="button" @click="reconnectProjectWithPicker(project)">
                        Choose folder
                      </button>
                    </div>
                  </article>
                </div>
              </div>
              <p v-if="operationMessage" class="operation-message" role="status">
                {{ operationMessage }}
              </p>
              <p v-if="operationError" class="operation-error" role="alert">{{ operationError }}</p>
            </section>
          </div>
        </template>
      </main>
      <aside class="inspector" :class="{ collapsed: inspectorCollapsed }" aria-label="Inspector">
        <button
          type="button"
          class="inspector-toggle"
          :aria-expanded="!inspectorCollapsed"
          aria-controls="inspector-content"
          @click="inspectorCollapsed = !inspectorCollapsed"
        >
          <span aria-hidden="true">{{ inspectorCollapsed ? '›' : '‹' }}</span>
          <span v-if="!inspectorCollapsed">Inspector</span>
          <span v-else class="sr-only">Expand Inspector</span>
        </button>
        <div v-show="!inspectorCollapsed" id="inspector-content">
          <template v-if="architectureVisible && selectedArchitectureNode">
            <p>
              <strong>{{ selectedArchitectureNode.label }}</strong>
            </p>
            <p class="inspector-status">
              {{ selectedArchitectureNode.layer }} · inferred presentation grouping
            </p>
            <p class="inspector-note">{{ selectedArchitectureNode.derivation }}</p>
            <p class="inspector-note">
              {{ selectedArchitectureNode.files?.length ?? 0 }} analyzed
              {{ selectedArchitectureNode.files?.length === 1 ? 'file' : 'files' }} ·
              {{
                architectureProjection?.edges.filter(
                  (edge) =>
                    edge.source === selectedArchitectureNode?.id ||
                    edge.target === selectedArchitectureNode?.id,
                ).length ?? 0
              }}
              supported connections in scope.
            </p>
            <details class="architecture-source-files" open>
              <summary>
                Grouped source files ({{ selectedArchitectureNode.files?.length ?? 0 }})
              </summary>
              <ul class="architecture-source-list">
                <li v-for="file in selectedArchitectureNode.files" :key="file">{{ file }}</li>
              </ul>
            </details>
            <h3>Depends on</h3>
            <ul>
              <li
                v-for="edge in architectureProjection?.edges.filter(
                  (item) => item.source === selectedArchitectureNode?.id,
                )"
                :key="edge.id"
              >
                <button
                  type="button"
                  class="inspector-related-link"
                  @click="
                    selectArchitectureNode(
                      architectureProjection!.nodes.find((node) => node.id === edge.target)!,
                    )
                  "
                >
                  {{ edge.kind }} →
                  {{ architectureProjection?.nodes.find((node) => node.id === edge.target)?.label }}
                </button>
                · {{ edge.contributors?.length ?? 1 }} source
                {{ (edge.contributors?.length ?? 1) === 1 ? 'fact' : 'facts' }}
              </li>
            </ul>
            <p
              v-if="
                !architectureProjection?.edges.some(
                  (edge) => edge.source === selectedArchitectureNode?.id,
                )
              "
              class="inspector-note"
            >
              No outgoing connections found in analyzed scope.
            </p>
            <h3>Used by</h3>
            <ul>
              <li
                v-for="edge in architectureProjection?.edges.filter(
                  (item) => item.target === selectedArchitectureNode?.id,
                )"
                :key="edge.id"
              >
                <button
                  type="button"
                  class="inspector-related-link"
                  @click="
                    selectArchitectureNode(
                      architectureProjection!.nodes.find((node) => node.id === edge.source)!,
                    )
                  "
                >
                  {{ architectureProjection?.nodes.find((node) => node.id === edge.source)?.label }}
                  → {{ edge.kind }}
                </button>
                · {{ edge.contributors?.length ?? 1 }} source
                {{ (edge.contributors?.length ?? 1) === 1 ? 'fact' : 'facts' }}
              </li>
            </ul>
            <p
              v-if="
                !architectureProjection?.edges.some(
                  (edge) => edge.target === selectedArchitectureNode?.id,
                )
              "
              class="inspector-note"
            >
              No incoming connections found in analyzed scope.
            </p>
          </template>
          <template v-else-if="architectureVisible && selectedArchitectureEdge">
            <p>
              <strong>{{ selectedArchitectureEdge.kind }}</strong>
            </p>
            <p class="inspector-status">
              {{
                architectureProjection?.nodes.find(
                  (node) => node.id === selectedArchitectureEdge?.source,
                )?.label
              }}
              →
              {{
                architectureProjection?.nodes.find(
                  (node) => node.id === selectedArchitectureEdge?.target,
                )?.label
              }}
            </p>
            <p class="inspector-note">
              {{ selectedArchitectureEdge.contributors?.length ?? 1 }} contributing static facts.
              Imports do not establish calls or runtime behavior.
            </p>
            <ul>
              <li v-for="fact in selectedArchitectureEdge.contributors" :key="fact.id">
                {{ fact.location?.relativePath ?? 'Authorized source evidence'
                }}<span v-if="fact.location"
                  >:{{ fact.location.startLine }}:{{ fact.location.startColumn }}</span
                >
              </li>
            </ul>
          </template>
          <template v-else-if="architectureVisible && architectureSelectedArea">
            <p>
              <strong>{{ architectureSelectedArea }}</strong>
            </p>
            <p class="inspector-status">
              {{
                architectureAreas.find((area) => area.name === architectureSelectedArea)?.modules
                  .length ?? 0
              }}
              modules ·
              {{
                architectureAreas.find((area) => area.name === architectureSelectedArea)?.files
                  .length ?? 0
              }}
              unique analyzed files
            </p>
            <h3>Modules in this area</h3>
            <ul>
              <li
                v-for="module in architectureAreas.find(
                  (area) => area.name === architectureSelectedArea,
                )?.modules"
                :key="module.id"
              >
                <button
                  type="button"
                  class="inspector-related-link"
                  @click="selectArchitectureNode(module)"
                >
                  {{ module.layer }} · {{ module.files?.length ?? 0 }} files
                </button>
              </li>
            </ul>
            <p class="inspector-note">
              Cross-area connections reflect supported static facts only. Select a module for
              direction and provenance.
            </p>
          </template>
          <template v-else-if="architectureVisible">
            <p><strong>Project overview</strong></p>
            <p class="inspector-status">{{ architectureProjectType }}</p>
            <p v-if="selectedObservation?.declaredFrameworks?.length" class="inspector-note">
              Declared technologies: {{ selectedObservation.declaredFrameworks.join(', ') }}
            </p>
            <p class="inspector-note">
              {{ architectureAreas.length }} areas ·
              {{ architectureProjection?.nodes.length ?? 0 }} modules ·
              {{ architectureProjection?.edges.length ?? 0 }} supported connections.
            </p>
            <p v-if="architectureAreas.length" class="inspector-note">
              Analyzed areas: {{ architectureAreas.map((area) => area.name).join(', ') }}.
            </p>
            <template v-if="architectureOverviewConnections.length">
              <h3>Supported dependencies</h3>
              <ul class="inspector-overview-links">
                <li v-for="item in architectureOverviewConnections" :key="item">{{ item }}</li>
              </ul>
              <p v-if="(architectureProjection?.edges.length ?? 0) > 4" class="inspector-note">
                Select a module to inspect the remaining connections and their source locations.
              </p>
            </template>
            <p v-else class="inspector-note">No connections found within analyzed scope.</p>
            <p class="inspector-note">
              {{ symbolAnalysis?.coverage?.counts.parsedInputs ?? 0 }}/{{
                symbolAnalysis?.coverage?.counts.eligibleSourceFiles ?? 0
              }}
              eligible files analyzed{{
                architectureProjection?.status === 'PARTIAL'
                  ? '; unseen dependencies remain unknown'
                  : ''
              }}.
            </p>
            <p v-if="symbolAnalysis?.coverage" class="inspector-note">
              Coverage: {{ symbolAnalysis.coverage.counts.observedStructureEntries }} discovered
              entries · {{ symbolAnalysis.coverage.counts.eligibleSourceFiles }} eligible source
              files · {{ symbolAnalysis.coverage.counts.parsedInputs }} analyzed ·
              {{ symbolAnalysis.coverage.counts.unobservedInputs ?? 0 }} not analyzed in this
              bounded run.
            </p>
            <p class="inspector-note">
              Select a module to trace dependencies or a connection to inspect its source location.
              Imports do not prove execution or calls.
            </p>
          </template>
          <template v-else-if="selectedProject && selectedObservation">
            <p>
              <strong>{{ selectedProject.name }}</strong>
            </p>
            <p class="inspector-status">
              {{ selectedObservation.status }} · {{ selectedObservation.completedAt }}
            </p>
            <dl class="observation-details">
              <dt>Files</dt>
              <dd>{{ selectedObservation.fileCount }}</dd>
              <dt>Directories</dt>
              <dd>{{ selectedObservation.directoryCount }}</dd>
              <dt>Languages</dt>
              <dd>{{ selectedObservation.languageHints.join(', ') || 'Unknown' }}</dd>
              <dt>Declared frameworks</dt>
              <dd>{{ selectedObservation.declaredFrameworks.join(', ') || 'None detected' }}</dd>
              <dt>Manifests</dt>
              <dd>
                {{
                  selectedObservation.manifests.map((manifest) => manifest.path).join(', ') ||
                  'None detected'
                }}
              </dd>
              <dt>Git marker</dt>
              <dd>{{ selectedObservation.gitMarkerPresent ? 'Observed' : 'Not observed' }}</dd>
              <dt>Depth limit</dt>
              <dd>{{ selectedObservation.limits.maxDepth }}</dd>
            </dl>
            <p v-if="selectedObservation.limitReached" class="inspector-note">
              Limit: {{ selectedObservation.limitReached }}. Results are partial.
            </p>
            <section v-if="selectedObservation.adapterEvidence.length" class="adapter-evidence">
              <h3>Adapter evidence</h3>
              <ul>
                <li
                  v-for="entry in selectedObservation.adapterEvidence"
                  :key="`${entry.kind}:${entry.value}:${entry.evidencePath}`"
                >
                  <strong>{{ entry.value }}</strong> · {{ entry.status }} · {{ entry.evidencePath }}
                </li>
              </ul>
            </section>
          </template>
          <template v-else-if="selectedProject && selectedStructure && selectedDependency">
            <p>
              <strong>{{ selectedProject.name }}</strong>
            </p>
            <p class="inspector-status">Static dependency evidence</p>
            <dl class="observation-details">
              <dt>Relationship</dt>
              <dd>{{ selectedDependency.relationshipType }}</dd>
              <dt>Source</dt>
              <dd>{{ selectedDependency.relativeSourcePath }}</dd>
              <dt>Target</dt>
              <dd>
                {{ selectedDependency.resolvedTarget ?? selectedDependency.dependencyTarget }}
              </dd>
              <dt>Status</dt>
              <dd>{{ selectedDependency.resolutionStatus }}</dd>
              <dt>Location</dt>
              <dd>
                {{ selectedDependency.sourceLocation.startLine }}:{{
                  selectedDependency.sourceLocation.startColumn
                }}
              </dd>
              <dt>Revision</dt>
              <dd>{{ selectedDependency.sourceRevision }}</dd>
              <dt>Reason</dt>
              <dd>{{ selectedDependency.detectionReason }}</dd>
              <dt>Access</dt>
              <dd>Read-only · source content not exposed</dd>
            </dl>
          </template>
          <template v-else-if="selectedProject && selectedStructure && selectedDataBoundary">
            <p>
              <strong>{{ selectedProject.name }}</strong>
            </p>
            <p class="inspector-status">
              {{ dataBoundaryKindLabel(selectedDataBoundary.evidenceKind) }} ·
              {{ observationLabel(selectedDataBoundary.observation) }}
            </p>
            <dl class="observation-details">
              <dt>Evidence kind</dt>
              <dd>{{ dataBoundaryKindLabel(selectedDataBoundary.evidenceKind) }}</dd>
              <dt v-if="selectedDataBoundary.name">Name</dt>
              <dd v-if="selectedDataBoundary.name">{{ selectedDataBoundary.name }}</dd>
              <dt v-if="selectedDataBoundary.schemaName">Schema</dt>
              <dd v-if="selectedDataBoundary.schemaName">{{ selectedDataBoundary.schemaName }}</dd>
              <dt v-if="selectedDataBoundary.fieldPath">Reference field</dt>
              <dd v-if="selectedDataBoundary.fieldPath">{{ selectedDataBoundary.fieldPath }}</dd>
              <dt v-if="selectedDataBoundary.sourceModel">Source model</dt>
              <dd v-if="selectedDataBoundary.sourceModel">
                {{ selectedDataBoundary.sourceModel }}
              </dd>
              <dt v-if="selectedDataBoundary.target">Target model</dt>
              <dd v-if="selectedDataBoundary.target">{{ selectedDataBoundary.target }}</dd>
              <dt v-if="selectedDataBoundary.resolutionStatus">Resolution</dt>
              <dd v-if="selectedDataBoundary.resolutionStatus">
                {{ selectedDataBoundary.resolutionStatus }}
              </dd>
              <dt v-if="selectedDataBoundary.operation">Operation</dt>
              <dd v-if="selectedDataBoundary.operation">{{ selectedDataBoundary.operation }}</dd>
              <dt v-if="selectedDataBoundary.classification">Classification</dt>
              <dd v-if="selectedDataBoundary.classification">
                {{ selectedDataBoundary.classification }}
              </dd>
              <dt v-if="selectedDataBoundary.enclosingFunction">Enclosing function</dt>
              <dd v-if="selectedDataBoundary.enclosingFunction">
                {{ selectedDataBoundary.enclosingFunction }}
              </dd>
              <dt>Source</dt>
              <dd>{{ selectedDataBoundary.relativeSourcePath }}</dd>
              <dt>Location</dt>
              <dd>
                {{ selectedDataBoundary.sourceLocation.startLine }}:{{
                  selectedDataBoundary.sourceLocation.startColumn
                }}
              </dd>
              <dt>Why was this detected?</dt>
              <dd>{{ selectedDataBoundary.detectionReason }}</dd>
              <dt>Meaning</dt>
              <dd>{{ dataBoundaryDetectionExplanation(selectedDataBoundary.detectionReason) }}</dd>
              <dt>Access</dt>
              <dd>Read-only · raw source and sensitive values are not exposed</dd>
              <dt>Limitations</dt>
              <dd>{{ selectedDataBoundary.limitations.join(' ') }}</dd>
            </dl>
          </template>
          <template
            v-else-if="selectedProject && selectedStructure && selectedConfigurationEvidence"
          >
            <p>
              <strong>{{ selectedProject.name }}</strong>
            </p>
            <p class="inspector-status">
              {{ configurationEvidenceCategory(selectedConfigurationEvidence) }} ·
              {{ configurationEvidenceObservation(selectedConfigurationEvidence) }}
            </p>
            <dl class="observation-details">
              <dt>Candidate</dt>
              <dd>{{ configurationEvidenceLabel(selectedConfigurationEvidence) }}</dd>
              <dt v-if="'referenceKind' in selectedConfigurationEvidence">Diagnostic kind</dt>
              <dd v-if="'referenceKind' in selectedConfigurationEvidence">
                {{ selectedConfigurationEvidence.referenceKind }} ·
                {{ selectedConfigurationEvidence.accessPattern ?? '—' }}
              </dd>
              <dt v-if="'ruleKind' in selectedConfigurationEvidence">Diagnostic kind</dt>
              <dd v-if="'ruleKind' in selectedConfigurationEvidence">
                {{ selectedConfigurationEvidence.ruleKind }} ·
                {{ selectedConfigurationEvidence.conditionCategory }}
              </dd>
              <dt v-if="'classification' in selectedConfigurationEvidence">Classification</dt>
              <dd v-if="'classification' in selectedConfigurationEvidence">
                {{ selectedConfigurationEvidence.classification || 'Not established' }}
              </dd>
              <dt v-if="'explanation' in selectedConfigurationEvidence">Explanation</dt>
              <dd v-if="'explanation' in selectedConfigurationEvidence">
                {{ selectedConfigurationEvidence.explanation }}
              </dd>
              <dt v-if="'enclosingFunction' in selectedConfigurationEvidence">
                Enclosing function
              </dt>
              <dd v-if="'enclosingFunction' in selectedConfigurationEvidence">
                {{ selectedConfigurationEvidence.enclosingFunction || '—' }}
              </dd>
              <dt v-if="'dependencyKind' in selectedConfigurationEvidence">Diagnostic kind</dt>
              <dd v-if="'dependencyKind' in selectedConfigurationEvidence">
                {{ selectedConfigurationEvidence.dependencyKind }} · Not runtime verified
              </dd>
              <dt>Source</dt>
              <dd>{{ selectedConfigurationEvidence.relativeSourcePath }}</dd>
              <dt>Location</dt>
              <dd>
                {{ selectedConfigurationEvidence.sourceLocation.startLine }}:{{
                  selectedConfigurationEvidence.sourceLocation.startColumn
                }}
              </dd>
              <dt>Why was this detected?</dt>
              <dd>{{ selectedConfigurationEvidence.detectionReason }}</dd>
              <dt>Revision</dt>
              <dd :title="selectedConfigurationEvidence.sourceRevision">
                {{ selectedConfigurationEvidence.sourceRevision.slice(0, 12) }}…
              </dd>
              <dt>Access</dt>
              <dd>Read-only · values, raw source and runtime effects are not exposed</dd>
              <dt>Limitations</dt>
              <dd>{{ selectedConfigurationEvidence.limitations.join(' ') }}</dd>
            </dl>
          </template>
          <template v-else-if="selectedProject && selectedStructure && selectedApplication">
            <p>
              <strong>{{ selectedProject.name }}</strong>
            </p>
            <p class="inspector-status">
              {{ selectedApplication.kind }} ·
              {{ observationLabel(selectedApplication.observation) }}
            </p>
            <dl class="observation-details">
              <dt>Kind</dt>
              <dd>{{ selectedApplication.kind }}</dd>
              <dt>Function / name</dt>
              <dd>{{ applicationName(selectedApplication) }}</dd>
              <template v-if="selectedApplication.method">
                <dt>HTTP method</dt>
                <dd>{{ selectedApplication.method }}</dd>
              </template>
              <template v-if="selectedApplication.declaredPath">
                <dt>Declared route</dt>
                <dd>{{ selectedApplication.declaredPath }}</dd>
              </template>
              <template v-if="selectedApplication.composedPath">
                <dt>Composed route</dt>
                <dd>{{ selectedApplication.composedPath }}</dd>
              </template>
              <template v-if="selectedApplication.mountPath">
                <dt>Mount prefix</dt>
                <dd>{{ selectedApplication.mountPath }}</dd>
              </template>
              <template v-if="selectedApplication.handler">
                <dt>Handler reference</dt>
                <dd>{{ selectedApplication.handler }}</dd>
              </template>
              <template v-if="selectedApplication.container">
                <dt>Registration scope</dt>
                <dd>{{ selectedApplication.container }}</dd>
              </template>
              <template v-if="selectedApplication.order !== undefined">
                <dt>Registration order</dt>
                <dd>{{ selectedApplication.order }}</dd>
              </template>
              <dt>Source</dt>
              <dd>{{ selectedApplication.relativeSourcePath }}</dd>
              <dt>Location</dt>
              <dd>
                {{ selectedApplication.sourceLocation.startLine }}:{{
                  selectedApplication.sourceLocation.startColumn
                }}
              </dd>
              <dt>Revision</dt>
              <dd :title="selectedApplication.sourceRevision">
                {{ selectedApplication.sourceRevision.slice(0, 12) }}…
              </dd>
              <dt>Why was this detected?</dt>
              <dd>{{ selectedApplication.detectionReason }}</dd>
              <dt>Meaning</dt>
              <dd>{{ applicationDetectionExplanation(selectedApplication.detectionReason) }}</dd>
              <dt>Limitations</dt>
              <dd>{{ selectedApplication.limitations.join(' ') }}</dd>
            </dl>
            <p class="inspector-note">
              Static evidence only. Runtime execution and endpoint reachability are not established.
            </p>
          </template>
          <template v-else-if="selectedProject && selectedStructure && selectedSymbol">
            <p>
              <strong>{{ selectedProject.name }}</strong>
            </p>
            <p class="inspector-status">Syntax-only symbol evidence</p>
            <dl class="observation-details">
              <dt>Name</dt>
              <dd>{{ selectedSymbol.name }}</dd>
              <dt>Kind</dt>
              <dd>{{ selectedSymbol.kind }}</dd>
              <dt>Relative source path</dt>
              <dd>{{ selectedSymbol.relativePath }}</dd>
              <dt>Start</dt>
              <dd>{{ selectedSymbol.span.startLine }}:{{ selectedSymbol.span.startColumn }}</dd>
              <dt>End</dt>
              <dd>{{ selectedSymbol.span.endLine }}:{{ selectedSymbol.span.endColumn }}</dd>
              <dt>Parser</dt>
              <dd>{{ selectedSymbol.parserVersion }}</dd>
              <dt>Snapshot</dt>
              <dd>{{ selectedSymbol.snapshotId }}</dd>
              <dt>Access</dt>
              <dd>Read-only · source content not exposed</dd>
            </dl>
            <section class="symbol-explanation">
              <h3>What this declaration does — syntax evidence</h3>
              <p>{{ symbolExplanation(selectedSymbol) }}</p>
              <p class="inspector-note">
                Syntax facts do not establish runtime behavior, business purpose or external
                effects.
              </p>
            </section>
          </template>
          <template v-else-if="selectedProject && selectedStructure && selectedStructureEntry">
            <p>
              <strong>{{ selectedProject.name }}</strong>
            </p>
            <p class="inspector-status">{{ selectedStructure.status }} · metadata-only evidence</p>
            <dl class="observation-details">
              <dt>Name</dt>
              <dd>{{ structureBasename(selectedStructureEntry.relativePath) }}</dd>
              <dt>Type</dt>
              <dd>{{ selectedStructureEntry.kind === 'DIRECTORY' ? 'Directory' : 'File' }}</dd>
              <dt>Relative path</dt>
              <dd>{{ selectedStructureEntry.relativePath || selectedProject.name }}</dd>
              <dt>Extension</dt>
              <dd>{{ selectedStructureEntry.extension || 'Not applicable' }}</dd>
              <dt>Provenance</dt>
              <dd>Observed metadata · no source content read</dd>
              <dt>Access</dt>
              <dd>Read-only</dd>
            </dl>
          </template>
          <template v-else-if="selectedProject && selectedStructure">
            <p>
              <strong>{{ selectedProject.name }}</strong>
            </p>
            <p class="inspector-status">
              {{ selectedStructure.status }} · select an entry for metadata
            </p>
            <p class="inspector-note">
              Absolute project paths and source contents are not exposed.
            </p>
          </template>
          <p v-else>
            Nothing selected. Choose Observe or Structure on an active project to inspect bounded
            evidence.
          </p>
        </div>
      </aside>
    </div>
    <footer class="statusbar" aria-label="Global status">
      <span
        ><strong>Source</strong> {{ workspaceState.readOnly ? 'Read-only' : 'Unavailable' }}</span
      >
      <span><strong>AI</strong> Disabled</span>
      <span><strong>Jira</strong> Disconnected</span>
      <span class="statusbar-counts"
        >{{ workspaceState.registeredProjectCount }} registered ·
        {{ activeProjectCount }} active</span
      >
    </footer>
    <div
      v-if="showAddProject"
      class="dialog-backdrop"
      data-add-project-dialog
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-project-title"
      @keydown.esc="closeAddProject"
      @keydown="trapDialogFocus"
    >
      <q-card class="amber-dialog">
        <q-card-section class="dialog-header">
          <div>
            <div class="eyebrow">WORKSPACE</div>
            <h2>Add project</h2>
          </div>
          <q-btn
            flat
            round
            dense
            label="Close"
            aria-label="Close add project dialog"
            @click="closeAddProject"
          />
        </q-card-section>
        <q-card-section class="dialog-body">
          <div class="dialog-workspace">
            Saved workspace: <strong>{{ workspaceState.workspace?.name }}</strong>
          </div>
          <label class="quasar-field-label">
            Project name <span>(optional)</span>
            <q-input
              v-model="projectName"
              class="amber-field"
              outlined
              dense
              hide-bottom-space
              maxlength="120"
            />
          </label>
          <label class="quasar-field-label">
            Project role
            <q-select
              v-model="projectRole"
              class="amber-field"
              outlined
              dense
              hide-bottom-space
              dropdown-icon="none"
              :options="[
                { label: 'Other', value: 'OTHER' },
                { label: 'Frontend', value: 'FRONTEND' },
                { label: 'Backend', value: 'BACKEND' },
                { label: 'Full-stack', value: 'FULL_STACK' },
              ]"
              emit-value
              map-options
            />
          </label>
          <div class="dialog-note">Read-only access. The native folder picker is required.</div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancel" color="amber-4" @click="closeAddProject" />
          <q-btn
            unelevated
            label="Choose folder"
            color="amber-7"
            text-color="dark"
            :loading="isConnecting"
            :disable="!desktopAvailable"
            @click="connectProject"
          />
        </q-card-actions>
      </q-card>
    </div>
  </div>
</template>

<style>
@import url('@devatlas/design-tokens/tokens.css');
* {
  box-sizing: border-box;
}
body {
  margin: 0;
  min-width: 0;
  height: 100vh;
  overflow: hidden;
  background: var(--da-color-background);
  color: var(--da-color-text-primary);
  font-family: var(--da-font-interface);
}
button {
  font: inherit;
}
.shell,
#app {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}
.shell {
  display: grid;
  grid-template-rows: 56px minmax(0, 1fr) 32px;
  overflow: hidden;
  background: var(--da-color-background);
}
.toolbar,
.statusbar {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 0 20px;
  border-bottom: 1px solid var(--da-color-border);
  background: var(--da-color-sidebar);
}
.wordmark {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--da-color-primary);
  font-weight: 700;
  letter-spacing: 0.04em;
}
.wordmark img {
  width: 24px;
  height: 24px;
  object-fit: cover;
  border-radius: 5px;
}
.wordmark small {
  color: var(--da-color-primary);
  font-size: 10px;
  letter-spacing: 0.12em;
}
.wordmark span {
  color: var(--da-color-text-primary);
}
.toolbar-title {
  color: var(--da-color-text-secondary);
  font-size: 13px;
}
.toolbar-state {
  margin-left: auto;
  color: var(--da-color-success);
  font-size: 12px;
}
.body {
  min-height: 0;
  min-width: 0;
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr) minmax(220px, 280px);
  overflow: hidden;
}
.body.sidebar-collapsed {
  grid-template-columns: 64px minmax(0, 1fr) minmax(220px, 280px);
}
.body.inspector-collapsed {
  grid-template-columns: 220px minmax(0, 1fr) 48px;
}
.body.sidebar-collapsed.inspector-collapsed {
  grid-template-columns: 64px minmax(0, 1fr) 48px;
}
.sidebar,
.inspector,
.bottom-panel {
  min-width: 0;
  min-height: 0;
  background: var(--da-color-sidebar);
  border-right: 1px solid var(--da-color-border);
}
.sidebar.collapsed {
  width: 64px;
}
.sidebar {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  overflow: hidden;
  overflow-x: hidden;
}
.brand-header {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--da-color-border);
}
.brand-header img {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  object-fit: cover;
  border-radius: 7px;
}
.brand-copy {
  min-width: 0;
  display: grid;
  gap: 2px;
}
.brand-copy strong {
  color: var(--da-color-text-primary);
  font-size: 13px;
}
.brand-copy span {
  color: var(--da-color-text-secondary);
  font-size: 10px;
}
.sidebar.collapsed .brand-header {
  justify-content: center;
  padding-inline: 8px;
}
.collapse {
  margin-left: auto;
  border: 1px solid var(--da-color-border);
  background: transparent;
  color: var(--da-color-text-primary);
  cursor: pointer;
}
.sidebar-navigation {
  min-height: 0;
  overflow: auto;
}
.sidebar nav {
  padding: 6px 10px 10px;
}
.nav-group h2,
.inspector h2 {
  margin: 6px 6px 2px;
  color: var(--da-color-text-secondary);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.nav-item {
  width: 100%;
  min-height: 32px;
  padding: 4px 8px;
  border: 0;
  background: transparent;
  color: var(--da-color-text-secondary);
  text-align: left;
  cursor: not-allowed;
  display: flex;
  align-items: center;
  gap: 9px;
  border-radius: var(--da-radius-sm);
}
.nav-item:hover {
  background: var(--da-color-hover);
  color: var(--da-color-text-primary);
}
.module-search-label {
  display: grid;
  gap: 4px;
  margin: 4px 0 8px;
  color: var(--da-color-text-secondary);
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.module-search-label input {
  min-width: 0;
  min-height: 30px;
  padding: 5px 7px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-background);
  color: var(--da-color-text-primary);
  font-size: 11px;
  text-transform: none;
  letter-spacing: normal;
}
.module-search-label input:focus {
  outline: 2px solid var(--da-color-primary);
  outline-offset: 1px;
}
.module-search-label button {
  width: fit-content;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--da-color-primary);
  cursor: pointer;
  font-size: 10px;
  text-transform: none;
}
.nav-empty {
  margin: 10px 4px;
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.nav-group {
  margin: 0 0 5px;
}
.nav-group-toggle,
.nav-module {
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--da-color-text-secondary);
  cursor: pointer;
  text-align: left;
}
.nav-group-toggle {
  display: flex;
  align-items: center;
  min-height: 32px;
  gap: 8px;
  padding: 4px 8px;
  border-radius: var(--da-radius-sm);
  font-size: 11px;
  font-weight: 700;
}
.nav-group-toggle:hover,
.nav-module:hover,
.nav-module.active {
  background: var(--da-color-hover);
  color: var(--da-color-text-primary);
}
.nav-group-caret {
  margin-left: auto;
  color: var(--da-color-primary);
  font-size: 14px;
}
.nav-module-list {
  display: grid;
  gap: 1px;
  margin: 1px 0 4px 8px;
}
.nav-module {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) auto;
  align-items: center;
  min-height: 28px;
  gap: 5px;
  padding: 3px 5px;
  border-left: 2px solid transparent;
  border-radius: var(--da-radius-sm);
  font-size: 10px;
}
.nav-module.active {
  border-left-color: var(--da-color-primary);
}
.nav-module-id {
  color: var(--da-color-primary);
  font-family: var(--da-font-code);
  font-size: 10px;
}
.nav-module-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nav-module-status {
  color: var(--da-color-text-secondary);
  font-size: 8px;
  letter-spacing: 0.04em;
}
.sidebar.collapsed .sidebar-navigation nav {
  padding-inline: 6px;
}
.sidebar.collapsed .nav-module-list {
  margin-left: 0;
}
.sidebar.collapsed .nav-module {
  grid-template-columns: 1fr;
  justify-items: center;
  min-height: 30px;
  padding-inline: 2px;
}
.sidebar.collapsed .nav-group-toggle {
  justify-content: center;
  padding-inline: 2px;
}
.nav-icon {
  width: 20px;
  flex: 0 0 20px;
  color: var(--da-color-primary);
  text-align: center;
}
.nav-item:focus-visible,
.collapse:focus-visible {
  outline: 3px solid var(--da-color-primary);
  outline-offset: 2px;
}
.workspace {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  align-content: start;
  justify-items: center;
  gap: 14px;
  padding: 20px 40px 12px;
}
.workspace:not(.registered) {
  gap: 8px;
  padding: 12px 32px 8px;
}
.workspace.registered {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  align-content: stretch;
  justify-items: stretch;
  overflow: hidden;
  padding: 8px 16px 6px;
}
.structure-view {
  width: 100%;
  height: auto;
  min-width: 0;
  min-height: 0;
  display: grid;
  grid-template-rows: auto auto 36px minmax(0, 1fr);
  gap: 4px;
  overflow: hidden;
}
.structure-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  padding: 0 4px 4px;
  border-bottom: 1px solid var(--da-color-border);
}
.structure-header-copy {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}
.structure-header-copy .secondary-action {
  margin: 0;
}
.structure-header h1 {
  margin: 0;
  font-size: 21px;
  line-height: 1.15;
}
.structure-header-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.structure-header-meta details {
  position: relative;
}
.structure-header-meta summary {
  color: var(--da-color-primary);
  cursor: pointer;
}
.structure-header-meta details > span {
  position: absolute;
  z-index: 3;
  top: 22px;
  right: 0;
  width: 220px;
  padding: 8px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-elevated, #242424);
  opacity: 1;
  color: var(--da-color-text-secondary);
  box-shadow: 0 8px 20px rgb(0 0 0 / 30%);
}
.structure-header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: flex-end;
  gap: 6px;
}
.structure-depth-control {
  display: grid;
  gap: 3px;
  color: var(--da-color-text-secondary);
  font-size: 11px;
  text-align: left;
}
.structure-depth-control select {
  min-height: 30px;
  padding: 0 26px 0 8px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
  color: var(--da-color-text-primary);
  font: inherit;
  color-scheme: dark;
}
.structure-depth-control select:focus-visible {
  outline: 2px solid var(--da-color-primary);
  outline-offset: 1px;
}
.structure-overview {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 14px;
  min-width: 0;
  padding: 0 4px;
}
.structure-summary {
  display: flex;
  flex: 1 1 560px;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 5px 14px;
  min-width: 0;
  color: var(--da-color-text-secondary);
  font-size: 11px;
}

.structure-knowledge {
  display: flex;
  flex: 0 1 auto;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
  min-width: 0;
}

.knowledge-status {
  margin: 0;
  color: var(--amber-300, #f4b740);
  font-size: 12px;
  line-height: 1.35;
}

.knowledge-changes {
  min-width: 0;
  margin: 0;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.knowledge-changes summary {
  width: fit-content;
  color: var(--da-color-primary);
  cursor: pointer;
}
.knowledge-change-list {
  display: grid;
  gap: 4px;
  max-height: 120px;
  margin-top: 5px;
  overflow: auto;
  padding: 6px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
}
.knowledge-change {
  display: grid;
  grid-template-columns: 130px minmax(120px, 0.8fr) minmax(180px, 1.4fr);
  gap: 8px;
  min-width: 0;
}
.knowledge-change span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cross-project-evidence {
  flex: 0 0 auto;
  margin-top: 6px;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.cross-project-evidence summary {
  width: fit-content;
  color: var(--da-color-primary);
  cursor: pointer;
}
.cross-project-row {
  display: grid;
  gap: 2px;
  margin-top: 5px;
  padding: 6px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
}
.cross-project-row small {
  color: var(--da-color-text-secondary);
}

.compact-header-action {
  white-space: nowrap;
}
.structure-summary strong {
  color: var(--da-color-text-primary);
  font-size: 14px;
}
.future-branch-slot {
  color: var(--da-color-text-secondary);
  font-style: italic;
}
.structure-tabs {
  display: flex;
  gap: 4px;
  flex: 0 0 auto;
  min-height: 36px;
  max-height: 44px;
  align-items: stretch;
  flex-shrink: 0;
  border-bottom: 1px solid var(--da-color-border);
  overflow-x: auto;
  scrollbar-width: thin;
}
.structure-tabs button {
  flex: 0 0 auto;
  min-height: 36px;
  padding: 0 12px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--da-color-text-secondary);
  font: inherit;
  cursor: pointer;
}
.structure-tabs button.active,
.structure-tabs button:hover,
.structure-tabs button:focus-visible {
  border-bottom-color: var(--da-color-primary);
  color: var(--da-color-text-primary);
  outline: none;
}
.architecture-explorer {
  min-width: 0;
  max-height: 360px;
  overflow: hidden;
  padding: 7px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
}
.architecture-header,
.architecture-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.architecture-header {
  justify-content: space-between;
  color: var(--da-color-text-primary);
  font-size: 13px;
}
.architecture-header > div:first-child span,
.architecture-note {
  color: var(--da-color-text-secondary);
}
.architecture-controls input,
.architecture-controls select {
  min-height: 28px;
  padding: 0 7px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-background);
  color: var(--da-color-text-primary);
  font: inherit;
  font-size: 12px;
}
.architecture-note {
  margin: 5px 0;
  font-size: 11px;
}
.architecture-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(320px, 1fr);
  gap: 8px;
  min-height: 0;
}
.architecture-canvas {
  min-height: 178px;
  overflow: hidden;
  border: 1px solid var(--da-color-border);
  background: #121212;
}
.architecture-graph-viewport {
  min-height: 176px;
  transform-origin: top left;
  transition: transform 120ms ease;
}
.architecture-edges {
  position: absolute;
  width: 100%;
  height: 40px;
  opacity: 0.65;
}
.architecture-edges line {
  stroke: var(--da-color-primary);
  stroke-width: 1.5;
}
.architecture-node-list {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 5px;
  min-height: 176px;
  padding: 12px;
}
.architecture-node {
  display: grid;
  gap: 2px;
  min-width: 110px;
  max-width: 190px;
  padding: 6px 8px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-elevated, #242424);
  opacity: 1;
  color: var(--da-color-text-primary);
  text-align: left;
  cursor: pointer;
}
.architecture-node:hover,
.architecture-node:focus-visible,
.architecture-node.selected {
  border-color: var(--da-color-primary);
  outline: none;
}
.architecture-node-kind {
  color: var(--da-color-primary);
  font-size: 10px;
  letter-spacing: 0.06em;
}
.architecture-node strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.architecture-node small {
  color: var(--da-color-text-secondary);
  font-size: 9px;
}
.architecture-table-wrap {
  min-width: 0;
  overflow: auto;
  border: 1px solid var(--da-color-border);
}
.architecture-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}
.architecture-table caption {
  padding: 6px;
  color: var(--da-color-text-secondary);
  text-align: left;
}
.architecture-table th,
.architecture-table td {
  padding: 5px 6px;
  border-bottom: 1px solid var(--da-color-border);
  text-align: left;
}
.architecture-table th {
  color: var(--da-color-text-secondary);
  font-weight: 500;
  text-transform: uppercase;
}
.architecture-table tbody tr {
  cursor: pointer;
}
.architecture-table tbody tr:hover,
.architecture-table tbody tr:focus-visible {
  background: var(--da-color-hover);
  outline: none;
}
.structure-limitation {
  margin: 0;
  flex: 0 0 auto;
  min-height: 0;
  padding: 10px;
  border: 1px solid var(--da-color-primary);
  border-radius: var(--da-radius-sm);
  color: var(--da-color-text-secondary);
  font-size: 13px;
  line-height: 1.35;
}
.structure-main {
  min-width: 0;
  min-height: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 8px;
  overflow: hidden;
}
.structure-main:not(.has-limitation) {
  grid-template-rows: minmax(0, 1fr);
}
.structure-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
.coverage-disclosure {
  flex: 0 0 auto;
  margin: 0 0 6px;
  padding: 0;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.coverage-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 28px;
  padding: 4px 7px;
  color: var(--da-color-primary);
}
.coverage-bar > span {
  min-width: 0;
}
.coverage-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  flex: 0 0 auto;
  margin-left: auto;
  width: 112px;
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: transparent;
  color: var(--da-color-primary);
  cursor: pointer;
  font: inherit;
  line-height: 1;
  white-space: nowrap;
}
.coverage-chevron {
  width: 14px;
  height: 14px;
  flex: 0 0 14px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
}
.coverage-toggle:hover,
.coverage-toggle:focus-visible {
  border-color: var(--da-color-primary);
}
.coverage-toggle:focus-visible {
  outline: 2px solid var(--da-color-primary);
  outline-offset: 2px;
}
.coverage-details {
  padding: 0 7px 5px;
}
.coverage-disclosure summary {
  color: var(--da-color-primary);
  cursor: pointer;
}
.coverage-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.coverage-diagnostics {
  display: grid;
  gap: 3px;
  max-height: 96px;
  margin: 5px 0 0;
  overflow: auto;
  padding-left: 18px;
}
.coverage-diagnostics li {
  min-width: 0;
}
.coverage-diagnostics span,
.coverage-diagnostics small {
  margin-left: 5px;
}
.structure-tab-toolbar {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 6px;
  padding: 0 0 8px;
}
.symbol-panel,
.dependency-panel,
.application-panel {
  width: 100%;
  min-width: 0;
  min-height: 0;
  height: auto;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 7px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
}
.help-icon {
  width: 20px;
  height: 20px;
  margin-left: 4px;
  border: 1px solid var(--da-color-border);
  border-radius: 50%;
  background: transparent;
  color: var(--da-color-primary);
  cursor: help;
}
.help-icon:focus-visible {
  outline: 2px solid var(--da-color-primary);
  outline-offset: 2px;
}
.symbol-panel-header,
.symbol-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.application-panel .symbol-panel-header {
  flex-wrap: wrap;
}
.application-panel .symbol-panel-header > div:first-child {
  flex: 0 1 142px;
}
.application-panel .symbol-filters {
  flex: 1 1 auto;
  flex-wrap: wrap;
  justify-content: flex-start;
}
.symbol-panel-header {
  flex: 0 0 auto;
  min-height: 38px;
  flex-wrap: wrap;
}
.symbol-panel-header > div:first-child {
  flex: 0 1 142px;
  min-width: 0;
  overflow: hidden;
  color: var(--da-color-text-primary);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.symbol-filters {
  flex: 1 1 auto;
  min-width: 0;
  justify-content: flex-start;
  flex-wrap: wrap;
  overflow: visible;
  scrollbar-width: thin;
  gap: 4px;
}
.symbol-filters .primary-action,
.symbol-filters .secondary-action {
  padding: 5px 7px;
  font-size: 11px;
  white-space: nowrap;
}
.symbol-filters select {
  max-width: 116px;
}
.symbol-filters > * {
  flex-shrink: 0;
}
.symbol-filters .primary-action {
  margin-left: auto;
}
.symbol-panel-header > div:first-child span {
  color: var(--da-color-text-secondary);
}
.symbol-description,
.symbol-summary {
  margin: 3px 0 0;
  color: var(--da-color-text-secondary);
  font-size: 13px;
  line-height: 1.2;
}
.symbol-summary {
  color: var(--da-color-text-primary);
}
.symbol-rejections {
  margin: 8px 0 0;
  padding-left: 18px;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.symbol-filters input:not([type='checkbox']),
.symbol-filters select {
  min-height: 28px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: #101010;
  color: var(--da-color-text-primary);
  font: inherit;
  font-size: 12px;
}
.compact-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--da-color-text-secondary);
  font-size: 12px;
  white-space: nowrap;
}
.symbol-file-group {
  display: grid;
  gap: 3px;
}
.symbol-file-group-title {
  margin: 6px 8px 2px;
  overflow: hidden;
  color: var(--da-color-text-secondary);
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.symbol-filters input:not([type='checkbox']) {
  width: 124px;
  padding: 0 8px;
}
.symbol-filters select {
  padding: 0 6px;
  color-scheme: dark;
}
.symbol-filters input:focus-visible,
.symbol-filters select:focus-visible {
  outline: 2px solid var(--da-color-primary);
  outline-offset: 1px;
}
.symbol-table {
  --evidence-grid: minmax(160px, 1.1fr) 100px minmax(160px, 1fr) 90px;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  margin-top: 4px;
}
.symbol-table-head,
.symbol-row {
  display: grid;
  align-items: center;
  grid-template-columns: var(--evidence-grid);
  column-gap: 10px;
}
.symbol-table-head {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--da-color-surface);
  flex: 0 0 27px;
  padding: 0 8px;
  border-bottom: 1px solid var(--da-color-border);
  color: var(--da-color-text-secondary);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.symbol-list {
  min-height: 0;
  overflow: auto;
  display: grid;
  align-content: start;
  gap: 3px;
  flex: 1 1 auto;
}
.application-panel .symbol-list {
  overflow: auto;
}
.application-table-head,
.application-panel .symbol-row {
  min-width: 760px;
  --evidence-grid: 110px minmax(180px, 1fr) 90px minmax(180px, 1fr) minmax(150px, 1fr);
}
.application-panel .symbol-cell {
  font-size: 14px;
}
.data-table-head,
.data-panel .symbol-row {
  min-width: 680px;
  --evidence-grid: 180px minmax(180px, 1fr) minmax(160px, 1fr) 100px;
}
.application-panel .symbol-name {
  font-size: 14px;
}
.symbol-row {
  width: 100%;
  min-height: 28px;
  min-width: 0;
  padding: 3px 8px;
  border: 1px solid transparent;
  border-radius: var(--da-radius-sm);
  background: transparent;
  color: var(--da-color-text-primary);
  text-align: left;
  cursor: pointer;
}
.symbol-row:hover,
.symbol-row:focus-visible,
.symbol-row.selected {
  border-color: var(--da-color-border);
  background: var(--da-color-hover);
  outline: none;
}
.symbol-cell {
  min-width: 0;
  overflow: hidden;
  color: var(--da-color-text-secondary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.symbol-name {
  color: var(--da-color-text-primary);
  font-size: 14px;
}
.symbol-match-count {
  flex: 0 0 auto;
  margin: 6px 0 0;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.evidence-pagination {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-height: 27px;
  margin-top: 3px;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.evidence-pagination label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.evidence-pagination select {
  min-height: 28px;
  padding: 2px 6px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface-raised);
  color: var(--da-color-text-primary);
}
.symbol-explanation {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--da-color-border);
}
.symbol-explanation h3 {
  margin: 0 0 6px;
  color: var(--da-color-text-primary);
  font-size: 12px;
}
.symbol-explanation p {
  margin: 0 0 6px;
}
.structure-tree-panel {
  min-width: 0;
  width: min(100%, 900px);
  display: grid;
  align-content: start;
  gap: 2px;
  padding: 6px 0 16px;
}
.structure-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  min-height: 30px;
  padding-top: 3px;
  padding-right: 10px;
  padding-bottom: 3px;
  border: 1px solid transparent;
  border-radius: var(--da-radius-sm);
  color: var(--da-color-text-primary);
  cursor: pointer;
  font-size: 15px;
  line-height: 1.2;
  outline: none;
  background-image: linear-gradient(
    to right,
    transparent 0,
    transparent 28px,
    color-mix(in srgb, var(--da-color-border) 55%, transparent) 28px,
    color-mix(in srgb, var(--da-color-border) 55%, transparent) 29px,
    transparent 29px
  );
}
.structure-row:hover,
.structure-row:focus-visible {
  border-color: var(--da-color-border);
  background: var(--da-color-hover);
}
.structure-row.selected {
  border-color: var(--da-color-primary);
  background: color-mix(in srgb, var(--da-color-primary) 12%, transparent);
}
.structure-chevron,
.structure-chevron-spacer {
  width: 20px;
  flex: 0 0 20px;
  text-align: center;
}
.structure-chevron {
  min-height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--da-color-primary);
  cursor: pointer;
}
.structure-chevron svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}
.structure-entry-icon {
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
  color: var(--da-color-primary);
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.6;
}
.structure-entry-icon path.open {
  fill: color-mix(in srgb, var(--da-color-primary) 22%, transparent);
}
.structure-entry-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.structure-empty {
  display: grid;
  align-content: center;
  justify-items: start;
  gap: 6px;
  min-height: 180px;
  color: var(--da-color-text-secondary);
}
.structure-empty strong {
  color: var(--da-color-text-primary);
  font-size: 15px;
}
.analysis-empty-state {
  display: grid;
  gap: 6px;
  align-content: center;
  min-height: 180px;
  padding: 16px;
  border: 1px dashed var(--da-color-border);
  border-radius: var(--da-radius-sm);
  color: var(--da-color-text-secondary);
}
.analysis-empty-state strong {
  color: var(--da-color-text-primary);
  font-size: 15px;
}
.adapter-evidence {
  margin-top: 16px;
  border-top: 1px solid var(--da-color-border);
  padding-top: 12px;
}
.adapter-evidence h3 {
  margin: 0 0 6px;
  color: var(--da-color-text-primary);
  font-size: 13px;
}
.adapter-evidence ul {
  display: grid;
  gap: 5px;
  margin: 0;
  padding-left: 16px;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.workspace-header,
.project-content {
  min-width: 0;
  width: 100%;
  max-width: 960px;
}
.workspace-header {
  flex: 0 0 auto;
}
.empty-header {
  text-align: center;
  padding-top: 0;
}
.empty-header .welcome-logo {
  width: 48px;
  height: 48px;
}
.empty-header .eyebrow {
  margin: 6px 0 0;
}
.registered-header {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  max-width: none;
  height: 120px;
  min-height: 120px;
  padding: 0 0 8px;
  border-bottom: 1px solid var(--da-color-border);
  overflow: hidden;
}
.registered-workspace {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: grid;
  grid-template-rows: 120px minmax(0, 1fr);
  gap: 8px;
}
.registered-header-copy {
  min-width: 0;
}
.registered-header-controls {
  display: grid;
  justify-items: end;
  gap: 6px;
  min-width: 0;
}
.workspace-header.registered-header h1 {
  margin: 4px 0 4px;
  font-size: 24px;
  line-height: 1.1;
}
.session-note,
.project-counts span {
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.session-note {
  margin: 0;
}
.project-counts {
  display: grid;
  gap: 4px;
  text-align: right;
}
.project-counts strong {
  color: var(--da-color-primary);
  font-size: 14px;
}
.project-content {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
.project-list-section {
  min-width: 0;
  min-height: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 6px;
}
.project-list-scroll {
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding-right: 4px;
}
.workspace-header .welcome-logo {
  display: block;
  margin: 0 auto;
}
.welcome {
  width: 100%;
}
.welcome-logo {
  width: 58px;
  height: 58px;
  object-fit: cover;
  border-radius: 18px;
  box-shadow:
    0 0 0 1px var(--da-color-border),
    0 12px 32px rgb(0 0 0 / 28%);
}
.eyebrow {
  color: var(--da-color-primary);
  font-size: 12px;
  letter-spacing: 0.12em;
}
.workspace-header h1 {
  font-size: 30px;
  margin: 5px 0 8px;
}
.module-page {
  width: min(100%, 900px);
  margin: 0 auto;
  padding: 18px 8px;
}
.module-page-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 28px;
}
.secondary-action {
  padding: 7px 11px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: transparent;
  color: var(--da-color-text-primary);
  cursor: pointer;
}
.module-page h1 {
  margin: 4px 0 8px;
  font-size: 28px;
}
.module-description,
.module-honesty {
  max-width: 680px;
  color: var(--da-color-text-secondary);
  line-height: 1.5;
}
.module-metadata {
  display: grid;
  grid-template-columns: 160px minmax(0, 1fr);
  gap: 8px 14px;
  margin-top: 24px;
  padding: 14px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-md);
  background: var(--da-color-surface);
  font-size: 12px;
}
.module-metadata dt {
  color: var(--da-color-text-secondary);
}
.module-metadata dd {
  margin: 0;
}
.module-status-badge {
  padding: 4px 8px;
  border: 1px solid var(--da-color-border);
  border-radius: 999px;
  color: var(--da-color-text-secondary);
  font-size: 10px;
  letter-spacing: 0.06em;
}
.module-status-badge.partial {
  border-color: var(--da-color-primary);
  color: var(--da-color-primary);
}
.module-status-badge.planned {
  color: var(--da-color-text-secondary);
}
.empty-header h1 {
  font-size: 28px;
  margin: 3px 0 5px;
}
.welcome h2 {
  margin: 0;
  font-size: 18px;
}
.section-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
  margin: 0;
}
.section-heading .eyebrow {
  margin: 0 0 4px;
}
.project-list-section h2 {
  margin: 0;
  font-size: 16px;
  line-height: 1.2;
}
.form-heading {
  margin: 0 0 2px;
  color: var(--da-color-text-primary) !important;
  font-weight: 700;
}
.workspace-header .tagline {
  margin: 0;
  color: var(--da-color-primary) !important;
  font-family: var(--da-font-code);
  font-size: 13px;
}
.empty-header + .project-content .welcome > p {
  margin: 6px 0;
  line-height: 1.35;
}
.welcome p:not(.eyebrow) {
  color: var(--da-color-text-secondary);
  line-height: 1.6;
}
.status-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 28px 0;
}
.status-grid div {
  border: 1px solid var(--da-color-border);
  background: var(--da-color-surface);
  border-radius: var(--da-radius-md);
  padding: 14px;
}
.status-grid strong,
.status-grid span {
  display: block;
}
.integration-status {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  padding: 6px 20px;
  border-top: 1px solid var(--da-color-border);
  background: var(--da-color-sidebar);
}
.integration-status div {
  display: flex;
  justify-content: flex-start;
  gap: 8px;
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.integration-status strong {
  color: var(--da-color-text-primary);
}
.connect-form {
  display: grid;
  gap: 10px;
  margin: 8px 0;
  padding: 10px;
  border: 1px solid var(--da-color-border);
  background: var(--da-color-surface);
  border-radius: var(--da-radius-md);
}
.connect-form label {
  display: grid;
  gap: 5px;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.connect-form label span {
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.connect-form input,
.connect-form select {
  min-height: 30px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-background);
  color: var(--da-color-text-primary);
  padding: 6px 9px;
}
.primary-action,
.project-card button {
  border: 1px solid var(--da-color-primary);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-primary);
  color: #101010;
  cursor: pointer;
  font-weight: 700;
  padding: 7px 12px;
}
.pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 0;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.workspace-actions {
  display: grid;
  grid-template-columns: minmax(130px, 1fr) auto;
  align-items: center;
  gap: 8px;
}
.workspace-actions .pagination {
  grid-column: 1 / -1;
  grid-row: 2;
}
.workspace-actions .add-project-action {
  grid-column: 2;
  grid-row: 1;
}
.workspace-actions .project-search {
  grid-column: 1;
  grid-row: 1;
  width: 100%;
}
.pagination-controls {
  display: flex;
  gap: 4px;
}
.pagination-controls button {
  min-height: 30px;
  min-width: 30px;
  padding: 4px 8px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
  color: var(--da-color-text-primary);
  cursor: pointer;
}
.pagination-controls button.selected {
  border-color: var(--da-color-primary);
  background: var(--da-color-primary);
  color: #101010;
}
.pagination-controls button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.primary-action:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.project-list {
  display: grid;
  gap: 6px;
}
.project-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 68px;
  padding: 8px 10px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
}
.project-card:has(.project-status.connected) {
  border-left: 4px solid var(--da-color-success);
}
.project-card:has(.project-status.disconnected) {
  border-left: 4px solid var(--da-color-border);
}
.project-card div {
  min-width: 0;
  display: grid;
  gap: 2px;
}
.project-card-details strong {
  line-height: 1.15;
}
.project-card-details {
  flex: 1 1 auto;
}
.project-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
}
.project-status.connected {
  color: var(--da-color-success);
}
.project-status.disconnected {
  color: var(--da-color-text-secondary);
}
.project-status i {
  width: 7px;
  height: 7px;
  display: inline-block;
  border-radius: 50%;
  background: currentColor;
}
.project-actions {
  display: flex !important;
  gap: 6px !important;
  align-items: center;
}
.project-card span {
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.project-card button {
  flex: 0 0 auto;
  background: transparent;
  color: var(--da-color-primary);
}
.operation-message,
.operation-error {
  margin: 10px 0;
  font-size: 12px;
}
.operation-message {
  color: var(--da-color-success);
}
.operation-error {
  color: var(--da-color-error);
}
.dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgb(0 0 0 / 60%);
}
.amber-dialog {
  width: min(92vw, 440px);
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-md);
  background: var(--da-color-surface);
  color: var(--da-color-text-primary);
}
.dialog-header {
  display: flex;
  align-items: start;
  justify-content: space-between;
  border-bottom: 1px solid var(--da-color-border);
}
.dialog-header h2 {
  margin: 4px 0 0;
  font-size: 20px;
}
.dialog-body {
  display: grid;
  gap: 14px;
}
.quasar-field-label {
  display: grid;
  gap: 6px;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.quasar-field-label span {
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.amber-field :deep(.q-field__control),
.amber-field .q-field__control {
  min-height: 42px;
  background: var(--da-color-background);
}
.amber-field :deep(.q-field__label),
.amber-field .q-field__label {
  color: var(--da-color-text-secondary);
}
.amber-field :deep(.q-field__native),
.amber-field :deep(.q-field__input),
.amber-field .q-field__native,
.amber-field .q-field__input {
  color: #ededed !important;
  -webkit-text-fill-color: #ededed !important;
  caret-color: var(--da-color-primary);
}
.amber-dialog .q-field__native,
.amber-dialog .q-field__input,
.amber-dialog input.q-field__native,
.amber-dialog input.q-field__input {
  color: #ededed !important;
  -webkit-text-fill-color: #ededed !important;
  caret-color: var(--da-color-primary) !important;
}
.amber-dialog input::selection {
  color: #101010;
  background: var(--da-color-primary);
}
.amber-field .q-select__dropdown-icon,
.amber-field :deep(.q-select__dropdown-icon) {
  display: none;
}
.amber-field.q-select :deep(.q-field__append)::after {
  content: '';
  display: block;
  width: 18px;
  height: 18px;
  margin-right: 4px;
  background: url('/branding/chevron-down.svg') center / 16px 16px no-repeat;
}
.amber-dialog .q-btn:focus-visible,
.amber-field :deep(.q-field--focused .q-field__control) {
  outline: 2px solid var(--da-color-primary);
  outline-offset: 2px;
}
.amber-field .q-field__control:before,
.amber-field .q-field__control:after {
  border-color: var(--da-color-border);
}
.amber-field.q-field--focused .q-field__control:after,
.amber-field .q-field--focused .q-field__control:after {
  border-color: var(--da-color-primary);
}
.q-menu {
  border: 1px solid var(--da-color-border) !important;
  border-radius: var(--da-radius-sm) !important;
  background: var(--da-color-surface) !important;
  color: var(--da-color-text-primary) !important;
  box-shadow: 0 16px 34px rgb(0 0 0 / 45%) !important;
}
.q-menu .q-item {
  min-height: 36px;
  color: var(--da-color-text-primary) !important;
}
.q-menu .q-item:hover,
.q-menu .q-item--active,
.q-menu .q-item--focused {
  background: var(--da-color-hover) !important;
  color: var(--da-color-primary) !important;
}
.add-project-dialog {
  width: min(100%, 420px);
  display: grid;
  gap: 12px;
  padding: 20px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-md);
  background: var(--da-color-surface);
  box-shadow: 0 18px 50px rgb(0 0 0 / 45%);
}
.add-project-dialog h2 {
  margin: 0;
  font-size: 20px;
}
.dialog-workspace,
.dialog-note {
  margin: 0;
  color: var(--da-color-text-secondary);
  font-size: 12px;
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.dialog-actions button {
  min-height: 34px;
  padding: 7px 12px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: transparent;
  color: var(--da-color-text-primary);
  cursor: pointer;
}
.dialog-actions .primary-action {
  border-color: var(--da-color-primary);
}
.observation-details {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 7px 10px;
  font-size: 12px;
}
.observation-details dt {
  color: var(--da-color-text-secondary);
}
.observation-details dd {
  margin: 0;
  overflow-wrap: anywhere;
}
.structure-tree {
  display: grid;
  gap: 4px;
  max-height: 280px;
  margin: 14px 0 0;
  padding: 0;
  overflow: auto;
  list-style: none;
  font-size: 12px;
}
.structure-tree li {
  display: flex;
  gap: 7px;
  min-width: 0;
  color: var(--da-color-text-secondary);
}
.structure-toggle {
  width: 16px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--da-color-primary);
  cursor: pointer;
}
.structure-tree code {
  overflow-wrap: anywhere;
  color: var(--da-color-text-primary);
}
.inspector-status,
.inspector-note {
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.status-grid span {
  margin-top: 6px;
  color: var(--da-color-text-secondary);
  font-size: 13px;
}
.inspector {
  min-width: 0;
  max-width: 420px;
  padding: 12px;
  overflow: auto;
  border-left: 1px solid var(--da-color-border);
  border-right: 0;
  resize: horizontal;
}
.inspector.collapsed {
  width: 48px;
  min-width: 48px;
  padding: 8px;
  overflow: hidden;
}
.inspector-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 30px;
  margin-bottom: 8px;
  padding: 0 6px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
  color: var(--da-color-text-primary);
  font: inherit;
  cursor: pointer;
}
.inspector.collapsed .inspector-toggle {
  width: 32px;
  justify-content: center;
  margin: 0;
  padding: 0;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.inspector p {
  color: var(--da-color-text-secondary);
  font-size: 13px;
}
.bottom-panel {
  padding: 12px 20px;
  border-top: 1px solid var(--da-color-border);
  border-right: 0;
  color: var(--da-color-text-secondary);
  font-size: 12px;
  overflow: auto;
}
.statusbar {
  justify-content: space-between;
  border-top: 1px solid var(--da-color-border);
  border-bottom: 0;
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.statusbar strong {
  color: var(--da-color-text-primary);
  margin-right: 5px;
}
.statusbar-counts {
  margin-left: auto;
}
.architecture-workspace {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: grid;
  grid-template-rows: auto auto auto auto minmax(0, 1fr);
  gap: 5px;
  overflow: hidden;
}
.architecture-workspace-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
}
.architecture-workspace-header h1 {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.architecture-workspace-titlebar,
.architecture-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.architecture-workspace-titlebar {
  justify-content: space-between;
  padding: 5px 9px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
}
.architecture-workspace-titlebar span,
.architecture-limit {
  color: var(--da-color-text-secondary);
}
.architecture-toolbar input,
.architecture-toolbar select {
  min-height: 32px;
  min-width: 120px;
  padding: 0 8px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
  color: var(--da-color-text-primary);
  font: inherit;
}
.architecture-toolbar .active {
  border-color: var(--da-color-primary);
  color: var(--da-color-primary);
}
.architecture-toolbar {
  position: relative;
  z-index: 4;
  isolation: isolate;
  flex-wrap: wrap;
  align-items: stretch;
  overflow: visible;
}
.architecture-toolbar input {
  flex: 1 1 180px;
  width: min(260px, 100%);
}
.architecture-toolbar select {
  flex: 0 1 170px;
}
.architecture-layer-filter {
  position: relative;
  flex: 0 1 170px;
  min-width: 120px;
}
.architecture-layer-filter summary {
  min-height: 32px;
  padding: 6px 28px 6px 8px;
  overflow: hidden;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
  color: var(--da-color-text-primary);
  cursor: pointer;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.architecture-layer-filter[open] {
  z-index: 12;
}
.architecture-layer-options {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 13;
  display: grid;
  width: max-content;
  min-width: 100%;
  max-height: 240px;
  overflow: auto;
  padding: 4px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface-raised);
  box-shadow: 0 10px 24px rgb(0 0 0 / 35%);
}
.architecture-layer-options button {
  padding: 7px 10px;
  border: 0;
  background: transparent;
  color: var(--da-color-text-primary);
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.architecture-layer-options button:hover,
.architecture-layer-options button:focus-visible,
.architecture-layer-options button[aria-selected='true'] {
  background: color-mix(in srgb, var(--da-color-primary) 18%, transparent);
  outline: none;
}
.architecture-toolbar > button {
  white-space: nowrap;
}
.architecture-mode-switch {
  display: inline-flex;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  overflow: hidden;
}
.architecture-mode-switch button {
  padding: 6px 10px;
  border: 0;
  background: transparent;
  color: var(--da-color-text-secondary);
  cursor: pointer;
}
.architecture-mode-switch button.active {
  background: color-mix(in srgb, var(--da-color-primary) 18%, transparent);
  color: var(--da-color-primary);
}
.architecture-more {
  position: relative;
  flex: 0 0 auto;
}
.architecture-more summary {
  padding: 6px 9px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  cursor: pointer;
}
.architecture-more[open] {
  z-index: 10;
}
.architecture-more button {
  display: block;
  width: 100%;
  padding: 7px 9px;
  border: 1px solid var(--da-color-border);
  background: var(--da-color-surface-raised);
  color: var(--da-color-text-primary);
  text-align: left;
  cursor: pointer;
}
.architecture-more > button {
  position: absolute;
  /* Keep the menu inside the central pane instead of extending into Inspector. */
  right: 0;
  left: auto;
  z-index: 11;
  min-width: 174px;
  box-sizing: border-box;
  white-space: nowrap;
}
.architecture-more > button:first-of-type {
  top: calc(100% + 4px);
}
.architecture-more > button + button {
  top: calc(100% + 43px);
}
.architecture-note {
  margin: 0;
  font-size: 11px;
  line-height: 1.25;
}
.architecture-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
}
.architecture-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  color: var(--da-color-text-secondary);
  font-size: 10px;
}
.architecture-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.architecture-legend i {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: var(--da-color-primary);
}
.architecture-legend [data-layer='Controllers'] i {
  background: #6ea9d6;
}
.architecture-legend [data-layer='Services'] i {
  background: #5ab49a;
}
.architecture-legend [data-layer='Models'] i {
  background: #9c8de0;
}
.architecture-legend [data-layer='Pages'] i {
  background: #6ea9d6;
}
.architecture-legend [data-layer='Components'] i {
  background: #5ab49a;
}
.architecture-layer-heading[data-layer='Controllers'],
.architecture-layer-heading[data-layer='Pages'] {
  fill: #6ea9d6;
}
.architecture-layer-heading[data-layer='Services'],
.architecture-layer-heading[data-layer='Components'] {
  fill: #5ab49a;
}
.architecture-layer-heading[data-layer='Models'] {
  fill: #9c8de0;
}
.architecture-graph-pane {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  min-height: 0;
  overflow: hidden;
}
.architecture-canvas {
  position: relative;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--da-color-border);
  background: #101010;
  outline: none;
}
.architecture-canvas:focus-visible {
  outline: 2px solid var(--da-color-primary);
  outline-offset: -2px;
}
.architecture-graph-viewport {
  position: absolute;
  left: 0;
  top: 0;
  width: max-content;
  height: max-content;
  transform-origin: top left;
  transition: transform 120ms ease;
}
.architecture-graph-stage {
  position: relative;
  touch-action: none;
}
.architecture-graph-svg {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.architecture-edge-line {
  fill: none;
  stroke: #737373;
  stroke-width: 1.5;
  cursor: pointer;
}
.architecture-graph-svg marker path {
  fill: #737373;
}
#architecture-arrow-traced path {
  fill: var(--da-color-primary);
}
.architecture-edge-hit {
  fill: none;
  stroke: transparent;
  stroke-width: 14;
  cursor: pointer;
}
.architecture-edge.selected .architecture-edge-line,
.architecture-edge.traced .architecture-edge-line {
  stroke: var(--da-color-primary);
  stroke-width: 2.5;
}
.architecture-layer-heading {
  fill: var(--da-color-primary);
  font-size: 14px;
  font-weight: 700;
}
.architecture-canvas-controls {
  position: absolute;
  z-index: 3;
  right: 8px;
  bottom: 8px;
  display: grid;
  grid-template-columns: repeat(4, 28px);
  gap: 3px;
  padding: 3px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
}
.architecture-canvas-controls button {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--da-color-border);
  border-radius: 3px;
  background: var(--da-color-surface-raised);
  color: var(--da-color-text-primary);
  cursor: pointer;
}
.architecture-canvas-controls button:hover,
.architecture-canvas-controls button:focus-visible {
  border-color: var(--da-color-primary);
}
.architecture-node {
  position: absolute;
  z-index: 1;
  display: grid;
  gap: 2px;
  width: 178px;
  height: 64px;
  padding: 7px 9px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface-raised);
  color: var(--da-color-text-primary);
  text-align: left;
  cursor: pointer;
}
.architecture-node:hover,
.architecture-node:focus-visible,
.architecture-node.selected {
  border-color: var(--da-color-primary);
  outline: 2px solid color-mix(in srgb, var(--da-color-primary) 45%, transparent);
}
.architecture-node strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.architecture-node-kind {
  color: var(--da-color-primary);
  font-size: 10px;
  letter-spacing: 0.06em;
}
.architecture-node-module {
  width: 178px;
  height: 64px;
  border-left: 4px solid var(--da-color-primary);
}
.architecture-node-module strong {
  font-size: 16px;
}
.architecture-node-module small {
  font-size: 14px;
}
.architecture-node-module[data-layer='Services'] {
  border-left-color: #5ab49a;
}
.architecture-node-module[data-layer='Models'] {
  border-left-color: #9c8de0;
}
.architecture-node-module[data-layer='Controllers'] {
  border-left-color: #6ea9d6;
}
.architecture-node-module[data-layer='Pages'] {
  border-left-color: #6ea9d6;
}
.architecture-node-module[data-layer='Components'] {
  border-left-color: #5ab49a;
}
.architecture-node.dimmed {
  opacity: 0.62;
}
.architecture-edge.dimmed {
  opacity: 0.4;
}
.architecture-source-list {
  max-height: 220px;
  overflow: auto;
  padding-right: 4px;
  margin-bottom: 0;
}
.architecture-source-files {
  margin-top: 12px;
  color: var(--da-color-text-secondary);
  max-height: 270px;
  overflow: hidden;
}
.architecture-source-files summary {
  color: var(--da-color-text-primary);
  cursor: pointer;
  padding: 4px 0;
}
.architecture-source-files .architecture-source-list {
  margin-top: 6px;
}
.architecture-gesture-hint {
  position: absolute;
  z-index: 2;
  left: 8px;
  bottom: 8px;
  max-width: calc(100% - 160px);
  padding: 3px 6px;
  border-radius: 3px;
  background: rgb(16 16 16 / 82%);
  color: var(--da-color-text-secondary);
  font-size: 10px;
  pointer-events: none;
}
#inspector-content h3 {
  font-size: 13px;
  line-height: 1.4;
  margin: 14px 0 6px;
}
.inspector-related-link {
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--da-color-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.inspector-related-link:hover,
.inspector-related-link:focus-visible {
  text-decoration: underline;
}
.architecture-node small {
  color: var(--da-color-text-secondary);
  font-size: 9px;
}
.architecture-relationship-panel,
.architecture-table-mode {
  min-width: 0;
  min-height: 0;
  overflow: auto;
  border: 1px solid var(--da-color-border);
  background: var(--da-color-surface);
}
.architecture-relationship-panel {
  padding: 10px;
}
.architecture-relationship-panel h2 {
  margin: 0 0 8px;
  font-size: 14px;
}
.architecture-relationship {
  display: grid;
  gap: 3px;
  width: 100%;
  margin-bottom: 6px;
  padding: 7px;
  border: 1px solid var(--da-color-border);
  background: var(--da-color-surface-raised);
  color: var(--da-color-text-primary);
  text-align: left;
  cursor: pointer;
}
.architecture-relationship span {
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.architecture-relationship:hover,
.architecture-relationship:focus-visible,
.architecture-relationship.selected {
  border-color: var(--da-color-primary);
  outline: none;
}
.architecture-table-mode {
  display: flex;
  flex-direction: column;
  padding: 0;
}
.architecture-table-mode .architecture-table {
  min-width: 600px;
  width: 100%;
  border-collapse: collapse;
}
.architecture-table caption {
  text-align: left;
  padding: 8px;
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.architecture-table th,
.architecture-table td {
  padding: 9px 10px;
  border-bottom: 1px solid var(--da-color-border);
  text-align: left;
}
.architecture-table thead {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--da-color-surface);
}
.architecture-table tbody tr.selected {
  background: color-mix(in srgb, var(--da-color-primary) 10%, transparent);
}
.architecture-table-footer {
  position: sticky;
  bottom: 0;
  margin-top: auto;
  padding: 7px 10px;
  border-top: 1px solid var(--da-color-border);
  background: var(--da-color-surface);
  color: var(--da-color-text-secondary);
  font-size: 11px;
}
.architecture-area-detail .inspector-related-link {
  margin-right: 12px;
}
.project-search,
.page-jump-label input {
  min-height: 30px;
  border: 1px solid var(--da-color-border);
  border-radius: var(--da-radius-sm);
  background: var(--da-color-surface);
  color: var(--da-color-text-primary);
  padding: 3px 7px;
}
.project-search {
  width: 145px;
}
.page-jump-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}
.page-jump-label input {
  width: 48px;
}
.pagination-controls {
  align-items: center;
}
.architecture-table-mode .architecture-table tbody tr {
  cursor: pointer;
}
.structure-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
}
.structure-header-copy {
  flex-wrap: nowrap;
}
.structure-header-copy h1 {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.structure-header-meta {
  flex-wrap: nowrap;
  white-space: nowrap;
}
@media (max-width: 980px) {
  .body {
    grid-template-columns: 176px minmax(0, 1fr) 200px;
  }
  .body.sidebar-collapsed {
    grid-template-columns: 64px minmax(0, 1fr) 200px;
  }
  .body.inspector-collapsed,
  .body.sidebar-collapsed.inspector-collapsed {
    grid-template-columns: 176px minmax(0, 1fr) 48px;
  }
  .workspace {
    padding: 18px 24px 10px;
  }
  .empty-header h1 {
    font-size: 32px;
  }
  .registered-header {
    width: 100%;
  }
  .registered-header-controls {
    gap: 6px;
  }
  .symbol-panel-header > div:first-child,
  .application-panel .symbol-panel-header > div:first-child {
    flex-basis: 100%;
  }
  .symbol-filters,
  .application-panel .symbol-filters {
    width: 100%;
  }
  .symbol-filters .primary-action {
    margin-left: 0;
  }
}
@media (max-width: 760px) {
  .structure-header {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .structure-header-copy,
  .structure-header-meta {
    flex-wrap: wrap;
  }
  .architecture-workspace {
    overflow: auto;
  }
  .architecture-graph-pane {
    grid-template-columns: 1fr;
    overflow: visible;
  }
  .architecture-relationship-panel {
    max-height: 260px;
  }
  .structure-header-actions {
    justify-content: flex-start;
  }
  .registered-header {
    align-items: start;
    flex-direction: column;
    gap: 8px;
  }
  .registered-header-controls {
    width: 100%;
    justify-items: start;
  }
  .project-counts {
    text-align: left;
  }
  .workspace-actions {
    justify-content: flex-start;
  }
  .registered-header {
    padding-bottom: 8px;
  }
}
</style>
