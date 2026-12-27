// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { printFile, printFileName, printSize } from './printFile';
import { RELICS, moldFrom } from './relics';

/** Reads an STL file back the way a slicer does. */
function readStl(file: ArrayBuffer) {
  const view = new DataView(file);
  const count = view.getUint32(80, true);
  expect(file.byteLength).toBe(84 + count * 50);
  return Array.from({ length: count }, (_, i) => {
    const point = (n: number) => [0, 4, 8].map((byte) => view.getFloat32(84 + i * 50 + n * 12 + byte, true));
    return { normal: point(0), corners: [point(1), point(2), point(3)] };
  });
}
type Triangles = ReturnType<typeof readStl>;

/** In a closed solid, every edge is used once in each direction. */
function badEdges(triangles: Triangles) {
  const uses = new Map<string, number>();
  for (const { corners } of triangles) {
    corners.forEach((corner, i) => {
      const edge = `${corner}>${corners[(i + 1) % 3]}`;
      uses.set(edge, (uses.get(edge) ?? 0) + 1);
    });
  }
  return [...uses].filter(([edge, count]) => count !== 1 || uses.get(edge.split('>').reverse().join('>')) !== 1).length;
}

function pieces(triangles: Triangles) {
  const parent = new Map<string, string>();
  const find = (id: string): string => {
    let root = id;
    while ((parent.get(root) ?? root) !== root) root = parent.get(root)!;
    parent.set(id, root);
    return root;
  };
  for (const { corners } of triangles) {
    const [first, ...others] = corners.map(String);
    for (const other of others) parent.set(find(other), find(first));
  }
  return new Set(triangles.flatMap(({ corners }) => corners.map((corner) => find(String(corner))))).size;
}

/** Positive only when the triangles face outward. */
const volume = (triangles: Triangles) =>
  Math.round(
    triangles.reduce((sum, { corners: [a, b, c] }) => {
    const [cx, cy, cz] = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]];
    return sum + (a[0] * cx + a[1] * cy + a[2] * cz) / 6;
    }, 0),
  );

describe.each(RELICS)('$name', (relic) => {
  const { hollow } = relic.mold;
  const triangles = readStl(printFile(hollow));

  test('is one closed solid with its outside facing out', () => {
    expect(badEdges(triangles)).toBe(0);
    expect(pieces(triangles)).toBe(1);
    const blocksOnly = hollow.size * 8 ** 3;
    expect(volume(triangles)).toBeGreaterThanOrEqual(blocksOnly);
    expect(volume(triangles)).toBeLessThan(blocksOnly * 1.1);
  });

  test('stands on the bed at the size in the message', () => {
    const points = triangles.flatMap(({ corners }) => corners);
    const span = (axis: number) => [Math.min(...points.map((p) => p[axis])), Math.max(...points.map((p) => p[axis]))];
    const spans = [0, 1, 2].map(span);
    expect(spans.map(([low]) => low)).toEqual([0, 0, 0]);
    expect(`${spans.map(([, high]) => high).join(' × ')} mm`).toBe(printSize(hollow));
  });
});

test('files are named after the relic', () => {
  expect(RELICS.map(printFileName)).toEqual([
    'horseshoe.stl',
    'crown.stl',
    'hammer.stl',
    'candlestand.stl',
    'gate-key.stl',
    'sword.stl',
    'helm.stl',
    'dragon.stl',
  ]);
});

test('blocks that meet only at an edge are joined by a 2 mm bead on both sides', () => {
  const { hollow } = moldFrom([['#.'], ['.#']]);
  const triangles = readStl(printFile(hollow));
  expect(badEdges(triangles)).toBe(0);
  expect(pieces(triangles)).toBe(1);
  expect(volume(triangles)).toBe(2 * 8 ** 3 + 2 * (2 * 2 * 8));
});

test('every triangle’s stated direction matches its corners', () => {
  for (const { normal, corners: [a, b, c] } of readStl(printFile(RELICS[1].mold.hollow))) {
    expect(Math.hypot(...normal)).toBeCloseTo(1);
    const along = (p: number[], q: number[]) => p.reduce((sum, n, i) => sum + (q[i] - n) * normal[i], 0);
    expect(along(a, b)).toBeCloseTo(0);
    expect(along(a, c)).toBeCloseTo(0);
  }
});
