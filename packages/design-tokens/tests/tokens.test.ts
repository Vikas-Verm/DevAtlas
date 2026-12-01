import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { colors, typography } from '../src/index.js';

describe('Obsidian Amber tokens', () => {
  it('preserves the approved palette', () => {
    expect(colors).toEqual({
      background: '#101010',
      sidebar: '#151515',
      surface: '#1B1B1B',
      elevated: '#242424',
      hover: '#292929',
      border: '#303030',
      primary: '#F5A524',
      primaryHover: '#FFB547',
      primaryText: '#101010',
      textPrimary: '#EDEDED',
      textSecondary: '#969696',
      selectedNavigation: '#292419',
      success: '#22C55E',
      warning: '#FACC15',
      error: '#F87171',
      information: '#60A5FA',
    });
  });
  it('keeps CSS variables consistent with TypeScript semantic values', () => {
    const css = readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8').toLowerCase();
    for (const value of Object.values(colors)) expect(css).toContain(value.toLowerCase());
  });
  it('exports approved typography families with fallbacks', () => {
    expect(typography.interface).toBe('IBM Plex Sans');
    expect(typography.code).toBe('JetBrains Mono');
    expect(typography.fallback).toContain('system-ui');
  });
});
