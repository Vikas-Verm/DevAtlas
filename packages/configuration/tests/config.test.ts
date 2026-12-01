import { describe, expect, it } from 'vitest';
import { defaultConfig, publicConfig, validateConfig } from '../src/index.js';

describe('safe configuration', () => {
  it('defaults to local, AI-off, Jira-off, read-only operation', () => {
    expect(defaultConfig.aiEnabled).toBe(false);
    expect(defaultConfig.jiraEnabled).toBe(false);
    expect(defaultConfig.sourceAccess).toBe('READ_ONLY');
  });
  it('rejects unsafe resource settings and hides data paths publicly', () => {
    expect(validateConfig({ ...defaultConfig, workerConcurrency: 8 })).not.toHaveLength(0);
    expect(publicConfig(defaultConfig)).not.toHaveProperty('dataDirectory');
  });
});
