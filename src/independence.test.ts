// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { expect, test } from 'vitest';

const SRC = import.meta.dirname;
const IMPORT = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;

/** The rules, relics, solver and workbench state must run without React, Three.js or a browser. */
const logicFiles = [
  'relics.ts',
  'progress.ts',
  'printFile.ts',
  'solver.ts',
  'savedSwitch.ts',
  'forge/stepDown.ts',
  'sound/tune.ts',
  'workbench/benchState.ts',
  'workbench/fillTiming.ts',
  'workbench/smokeRings.ts',
  'workbench/soundCue.ts',
  'workbench/statusText.ts',
  ...readdirSync(join(SRC, 'rules')).map((name) => `rules/${name}`),
].filter((path) => !path.includes('.test.'));

test.each(logicFiles)('%s imports only other game logic', (path) => {
  const source = readFileSync(join(SRC, path), 'utf8');
  const imported = [...source.matchAll(IMPORT)].map(([, target]) =>
    target.startsWith('.') ? `${relative(SRC, resolve(SRC, dirname(path), target))}.ts` : target,
  );
  expect(imported.filter((target) => !logicFiles.includes(target))).toEqual([]);
});
