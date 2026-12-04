export const ADAPTER_EVIDENCE_SCHEMA_VERSION = '1.0' as const;

export type AdapterEvidenceStatus = 'SUPPORTED' | 'UNKNOWN' | 'UNSUPPORTED';

export interface AdapterEvidence {
  schemaVersion: typeof ADAPTER_EVIDENCE_SCHEMA_VERSION;
  projectId: string;
  adapterId: string;
  kind: 'LANGUAGE' | 'FRAMEWORK';
  value: string;
  status: AdapterEvidenceStatus;
  evidencePath: string;
  reason: string;
}

const supportedLanguages: Record<string, string> = {
  '.js': 'JavaScript',
  '.jsx': 'JavaScript',
  '.py': 'Python',
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  '.vue': 'Vue',
};

const unsupportedLanguages = new Set(['.c', '.cpp', '.go', '.java', '.php', '.rb', '.rs']);

const supportedFrameworks = new Set([
  'Angular',
  'Django',
  'Express',
  'FastAPI',
  'Flask',
  'Quasar',
  'React',
  'Vue',
]);

interface ManifestEvidence {
  path: string;
  declaredFrameworks: string[];
}

export function buildAdapterEvidence(
  projectId: string,
  extensionEvidence: Record<string, string[]>,
  manifests: readonly ManifestEvidence[],
): AdapterEvidence[] {
  const evidence: AdapterEvidence[] = [];
  for (const extension of Object.keys(extensionEvidence).sort()) {
    const path = [...(extensionEvidence[extension] ?? [])].sort()[0] ?? `extension:${extension}`;
    const language = supportedLanguages[extension];
    const status: AdapterEvidenceStatus = language
      ? 'SUPPORTED'
      : unsupportedLanguages.has(extension)
        ? 'UNSUPPORTED'
        : 'UNKNOWN';
    evidence.push({
      schemaVersion: ADAPTER_EVIDENCE_SCHEMA_VERSION,
      projectId,
      adapterId: 'extension-language-v1',
      kind: 'LANGUAGE',
      value: language ?? extension,
      status,
      evidencePath: path,
      reason: language
        ? `File extension ${extension} is mapped to ${language}; no semantic analysis was performed.`
        : `No supported language adapter is registered for ${extension}.`,
    });
  }
  for (const manifest of [...manifests].sort((left, right) =>
    left.path.localeCompare(right.path),
  )) {
    const declared = [...new Set(manifest.declaredFrameworks)].sort();
    if (!declared.length) {
      evidence.push({
        schemaVersion: ADAPTER_EVIDENCE_SCHEMA_VERSION,
        projectId,
        adapterId: 'manifest-framework-v1',
        kind: 'FRAMEWORK',
        value: 'Unknown',
        status: 'UNKNOWN',
        evidencePath: manifest.path,
        reason:
          'The supported manifest was read, but no supported framework dependency was declared.',
      });
      continue;
    }
    for (const framework of declared) {
      const supported = supportedFrameworks.has(framework);
      evidence.push({
        schemaVersion: ADAPTER_EVIDENCE_SCHEMA_VERSION,
        projectId,
        adapterId: 'manifest-framework-v1',
        kind: 'FRAMEWORK',
        value: framework,
        status: supported ? 'SUPPORTED' : 'UNKNOWN',
        evidencePath: manifest.path,
        reason: supported
          ? 'Declared in a bounded supported manifest; runtime usage was not evaluated.'
          : 'Declared framework was not recognized by the bounded adapter.',
      });
    }
  }
  return evidence;
}
