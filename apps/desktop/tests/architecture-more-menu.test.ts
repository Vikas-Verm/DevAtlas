import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/renderer/App.vue', import.meta.url), 'utf8');

describe('Architecture Explorer More menu geometry', () => {
  it('right-aligns the opaque menu within the central toolbar boundary', () => {
    const menuRule = source.match(/\.architecture-more > button \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(menuRule).toContain('position: absolute;');
    expect(menuRule).toContain('right: 0;');
    expect(menuRule).toContain('left: auto;');
    expect(menuRule).toContain('min-width: 174px;');

    const moreRule = source.match(/\.architecture-more \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(moreRule).toContain('position: relative;');
    expect(source).toContain('background: var(--da-color-surface-raised);');
  });
});
