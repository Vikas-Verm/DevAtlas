import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeVlq(segment: string): number[] {
  const values: number[] = [];
  let value = 0;
  let shift = 0;
  for (const character of segment) {
    const digit = BASE64.indexOf(character);
    if (digit < 0) throw new Error(`Invalid source-map digit: ${character}`);
    value |= (digit & 31) << shift;
    if ((digit & 32) === 0) {
      values.push(value & 1 ? -(value >> 1) : value >> 1);
      value = 0;
      shift = 0;
    } else {
      shift += 5;
    }
  }
  return values;
}

function resolveGeneratedLocation(
  mappings: string,
  generatedLine: number,
  generatedColumn: number,
): { sourceIndex: number; sourceLine: number; sourceColumn: number } | undefined {
  let sourceIndex = 0;
  let sourceLine = 0;
  let sourceColumn = 0;
  const lines = mappings.split(';');
  let best: { sourceIndex: number; sourceLine: number; sourceColumn: number } | undefined;

  for (let lineIndex = 0; lineIndex <= generatedLine; lineIndex += 1) {
    let generatedColumnCursor = 0;
    for (const segment of lines[lineIndex]?.split(',') ?? []) {
      if (!segment) continue;
      const values = decodeVlq(segment);
      generatedColumnCursor += values[0] ?? 0;
      if (values.length < 4) continue;
      sourceIndex += values[1];
      sourceLine += values[2];
      sourceColumn += values[3];
      if (lineIndex === generatedLine && generatedColumnCursor <= generatedColumn) {
        best = { sourceIndex, sourceLine, sourceColumn };
      }
    }
  }
  return best;
}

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
    const generated = readFileSync(resolve(root, 'dist/src/server.js'), 'utf8');
    expect(generated).toContain('sourceMappingURL=server.js.map');

    const generatedLines = generated.split('\n');
    const generatedLineIndex = generatedLines.findIndex((line) => line.includes('listen'));
    expect(generatedLineIndex).toBeGreaterThanOrEqual(0);
    const generatedColumn = generatedLines[generatedLineIndex].indexOf('listen');
    const mapped = resolveGeneratedLocation(
      sourceMap.mappings,
      generatedLineIndex,
      generatedColumn,
    );
    expect(mapped).toEqual({ sourceIndex: 0, sourceLine: 4, sourceColumn: 27 });

    const original = readFileSync(resolve(root, 'src/server.ts'), 'utf8').split('\n');
    expect(original[mapped.sourceLine]).toContain('listen');
    expect(original[mapped.sourceLine].slice(mapped.sourceColumn, mapped.sourceColumn + 6)).toBe(
      'listen',
    );
  });
});
