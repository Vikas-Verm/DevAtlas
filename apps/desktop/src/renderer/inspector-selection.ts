export type InspectorAnalysisKind =
  'structure' | 'symbols' | 'dependencies' | 'application' | 'data' | 'configuration';

export interface InspectorContext {
  projectId: string;
  snapshotId: string;
  analysisKind: InspectorAnalysisKind;
  sourceRevision?: string;
}

export interface InspectorEvidenceIdentity {
  id: string;
  projectId: string;
  snapshotId: string;
  sourceRevision?: string;
}

export function isInspectorEvidenceCompatible(
  evidence: InspectorEvidenceIdentity,
  context: InspectorContext,
  kind: InspectorAnalysisKind,
): boolean {
  if (kind !== context.analysisKind) return false;
  if (evidence.projectId !== context.projectId || evidence.snapshotId !== context.snapshotId)
    return false;
  return (
    !context.sourceRevision ||
    !evidence.sourceRevision ||
    evidence.sourceRevision === context.sourceRevision
  );
}
