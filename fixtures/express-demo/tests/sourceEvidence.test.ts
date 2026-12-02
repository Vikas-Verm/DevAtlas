import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

describe('stable source evidence', () => {
  it('retains discoverable symbols and compiled source maps', () => {
    const app = readFileSync(resolve(root, 'src/app.ts'), 'utf8');
    const service = readFileSync(resolve(root, 'src/services/userService.ts'), 'utf8');
    const route = readFileSync(resolve(root, 'src/routes/userRoutes.ts'), 'utf8');
    expect(app).toContain("app.use('/api', createUserRouter");
    expect(route).toContain("router.patch('/users/:id'");
    expect(service).toContain('updateUser');
    const mapPath = resolve(root, 'dist/src/server.js.map');
    expect(existsSync(mapPath)).toBe(true);
    const sourceMap = JSON.parse(readFileSync(mapPath, 'utf8')) as {
      file: string;
      sources: string[];
      mappings: string;
    };
    expect(sourceMap.file).toBe('server.js');
    expect(sourceMap.sources).toContain('../../src/server.ts');
    expect(sourceMap.mappings.length).toBeGreaterThan(20);
    expect(readFileSync(resolve(root, 'dist/src/server.js'), 'utf8')).toContain(
      'sourceMappingURL=server.js.map',
    );
  });
});
