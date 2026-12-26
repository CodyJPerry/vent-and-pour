// @vitest-environment node
import { expect, test } from 'vitest';
import { RELICS, moldFrom } from '../relics';
import { rowsDeep } from './benchState';
import { shapeStone } from './stoneShape';

/** Three rows deep: open at the back and middle, solid at the front. */
const mold = moldFrom([['#..', '###', '..#']]);
const parts = (cut: number) => [...shapeStone(mold, cut).keys()].sort();

test('a whole stone shows no cut face', () => {
  expect(parts(3)).toEqual(['hollow', 'rough']);
});

test('a cut stone shows its cut face, and stains where the hollow carries on', () => {
  expect(parts(0)).toEqual(['hollow', 'rough', 'sawn', 'stain']);
  expect(parts(2)).toEqual(['hollow', 'rough', 'sawn']);
});

const EVERY_CUT = RELICS.flatMap(({ id, mold: relicMold }) =>
  Array.from({ length: rowsDeep(relicMold) + 1 }, (_, cut) => ({ id, relicMold, cut })),
);

test('a finished shape is reused, and a different cut or mold gets its own', () => {
  expect(shapeStone(mold, 1)).toBe(shapeStone(mold, 1));
  expect(shapeStone(mold, 1)).not.toBe(shapeStone(mold, 2));
  expect(shapeStone(mold, 1)).not.toBe(shapeStone(RELICS[0].mold, 1));
});

test.each(EVERY_CUT)('$id cut at row $cut has no broken or folded surfaces', ({ relicMold, cut }) => {
  let folded = 0;
  for (const geometry of shapeStone(relicMold, cut).values()) {
    const { position, normal, uv } = geometry.attributes;
    for (const { array } of [position, normal, uv]) expect(array.every(Number.isFinite)).toBe(true);
    folded += countFolds(position.array);
  }
  expect(folded).toBe(0);
});

/** A share of one block face. Smaller folds are specks nobody can see. */
const VISIBLE_AREA = 0.01;

/** Counts visible triangles that point backwards. Each block face is 72 triangles that should agree. */
function countFolds(positions: ArrayLike<number>): number {
  const numbersPerFace = 72 * 9;
  let folds = 0;
  for (let face = 0; face < positions.length; face += numbersPerFace) {
    const normals = Array.from({ length: 72 }, (_, i) => triangleNormal(positions, face + i * 9));
    const average = [0, 1, 2].map((axis) => normals.reduce((sum, n) => sum + n[axis], 0));
    folds += normals.filter((n) => {
      const isBackwards = n[0] * average[0] + n[1] * average[1] + n[2] * average[2] < 0;
      return isBackwards && Math.hypot(...n) / 2 > VISIBLE_AREA;
    }).length;
  }
  return folds;
}

function triangleNormal(p: ArrayLike<number>, at: number): number[] {
  const [ux, uy, uz] = [0, 1, 2].map((axis) => p[at + 3 + axis] - p[at + axis]);
  const [vx, vy, vz] = [0, 1, 2].map((axis) => p[at + 6 + axis] - p[at + axis]);
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
}
