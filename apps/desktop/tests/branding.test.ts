import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';

describe('official DevAtlas AI branding', () => {
  it('keeps the owner-provided canonical PNG and expected square dimensions', () => {
    const logo = new URL('../assets/branding/devatlas-logo.png', import.meta.url);
    expect(existsSync(logo)).toBe(true);
    expect(statSync(logo).size).toBeGreaterThan(1000);
    const bytes = readFileSync(logo);
    expect(bytes.readUInt32BE(16)).toBe(1254);
    expect(bytes.readUInt32BE(20)).toBe(1254);
  });

  it('keeps branding local and wires the Electron display name and Dock guard', () => {
    const main = readFileSync(new URL('../src/main/main.ts', import.meta.url), 'utf8');
    const index = readFileSync(new URL('../src/renderer/index.html', import.meta.url), 'utf8');
    expect(main).toContain("app.setName('DevAtlas AI')");
    expect(main).toContain('app.dock.setIcon');
    expect(main).toContain('branding/devatlas-logo.png');
    expect(index).toContain('/branding/devatlas-logo.png');
    expect(index).not.toContain('http://');
    expect(index).not.toContain('https://');
  });
});
