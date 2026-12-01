export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type RuntimeMode = 'development' | 'test' | 'production';
export type NetworkPolicy = 'DENY' | 'LOCAL_ONLY' | 'ALLOWLIST';

export interface AppConfig {
  mode: RuntimeMode;
  environment: string;
  logLevel: LogLevel;
  dataDirectory: string;
  supportedProtocolVersions: readonly string[];
  aiEnabled: boolean;
  jiraEnabled: boolean;
  networkPolicy: NetworkPolicy;
  sourceAccess: 'READ_ONLY';
  workerConcurrency: number;
  jobTimeoutMs: number;
  maxPayloadBytes: number;
  traceRetentionDays: number;
  optionalServicesOnDemand: boolean;
}

export const defaultConfig: AppConfig = {
  mode: 'development',
  environment: 'local',
  logLevel: 'info',
  dataDirectory: './.devatlas/data',
  supportedProtocolVersions: ['1.0'],
  aiEnabled: false,
  jiraEnabled: false,
  networkPolicy: 'DENY',
  sourceAccess: 'READ_ONLY',
  workerConcurrency: 1,
  jobTimeoutMs: 30_000,
  maxPayloadBytes: 1_048_576,
  traceRetentionDays: 7,
  optionalServicesOnDemand: true,
};

export function validateConfig(config: AppConfig): string[] {
  const errors: string[] = [];
  if (
    !Number.isInteger(config.workerConcurrency) ||
    config.workerConcurrency < 1 ||
    config.workerConcurrency > 4
  )
    errors.push('workerConcurrency must be an integer from 1 to 4');
  if (
    !Number.isInteger(config.jobTimeoutMs) ||
    config.jobTimeoutMs < 1000 ||
    config.jobTimeoutMs > 3_600_000
  )
    errors.push('jobTimeoutMs must be between 1000 and 3600000');
  if (
    !Number.isInteger(config.maxPayloadBytes) ||
    config.maxPayloadBytes < 1024 ||
    config.maxPayloadBytes > 10_485_760
  )
    errors.push('maxPayloadBytes is outside safe bounds');
  if (
    !Number.isInteger(config.traceRetentionDays) ||
    config.traceRetentionDays < 1 ||
    config.traceRetentionDays > 365
  )
    errors.push('traceRetentionDays is outside safe bounds');
  if (!['development', 'test', 'production'].includes(config.mode))
    errors.push('unsupported runtime mode');
  if (!['debug', 'info', 'warn', 'error'].includes(config.logLevel))
    errors.push('unsupported log level');
  if (!['DENY', 'LOCAL_ONLY', 'ALLOWLIST'].includes(config.networkPolicy))
    errors.push('unsupported network policy');
  if (config.sourceAccess !== 'READ_ONLY') errors.push('source access must remain read-only');
  return errors;
}

export function publicConfig(
  config: AppConfig,
): Omit<AppConfig, 'dataDirectory'> & { dataDirectoryConfigured: boolean } {
  const { dataDirectory, ...safe } = config;
  void dataDirectory;
  return { ...safe, dataDirectoryConfigured: true };
}
