import { describe, expect, it } from 'vitest';
import { colors, typography } from '../src/index.js';

describe('Obsidian Amber tokens', () => {
  it('preserves the approved palette', () => {
    expect(colors).toMatchObject({
      background: '#101010',
      sidebar: '#151515',
      surface: '#1B1B1B',
      primary: '#F5A524',
      primaryHover: '#FFB547',
      textPrimary: '#EDEDED',
    });
  });
  it('exports approved typography families with fallbacks', () => {
    expect(typography.interface).toBe('IBM Plex Sans');
    expect(typography.code).toBe('JetBrains Mono');
    expect(typography.fallback).toContain('system-ui');
  });
});
