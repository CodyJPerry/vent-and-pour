import type { Relic } from './relics';
import { ALL_DIRECTIONS, type Blocks, type Position, blockId, neighbor } from './rules/blocks';

/** One block prints 8 mm wide, so the tallest relic is 80 mm. */
const BLOCK_MM = 8;
/** Small cubes per block when a relic needs beads. Each bead is one small cube thick: 2 mm. */
const SPLIT = 4;

type Point = [x: number, y: number, z: number];
type Triangle = [Point, Point, Point];

/** For example "gate-key.stl". */
export const printFileName = ({ name }: Relic) => `${name.replace(/^The /, '').toLowerCase().replaceAll(' ', '-')}.stl`;

/** Width, depth and height as the relic stands on the print bed. */
export function printSize(blocks: Blocks): string {
  const [width, height, depth] = extent(blocks);
  return `${width * BLOCK_MM} × ${depth * BLOCK_MM} × ${height * BLOCK_MM} mm`;
}

/** The relic as a binary STL file: an 80-byte header, a count, then 50 bytes for each triangle. */
export function printFile(blocks: Blocks): ArrayBuffer {
  const triangles = surface(blocks);
  const file = new DataView(new ArrayBuffer(84 + triangles.length * 50));
  file.setUint32(80, triangles.length, true);
  triangles.forEach((triangle, i) => {
    const numbers = [...normalOf(triangle), ...triangle.flat()];
    numbers.forEach((value, j) => file.setFloat32(84 + i * 50 + j * 4, value, true));
  });
  return file.buffer;
}

/** Two triangles for every outer face. Faces between two blocks are left out, so the result is one closed skin. */
function surface(relic: Blocks): Triangle[] {
  const { blocks, size } = withBeads(relic);
  const depth = extent(relic)[2] * BLOCK_MM;
  // Print beds are flat in x and y with z up, and the relic's corner sits at zero.
  const onBed = ([x, y, z]: Point): Point => [(x + 0.5) * size, depth - (z + 0.5) * size, (y + 0.5) * size];

  return [...blocks.values()].flatMap((block) =>
    ALL_DIRECTIONS.flatMap((direction): Triangle[] => {
      if (blocks.has(blockId(neighbor(block, direction)))) return [];
      const axis = direction.findIndex((n) => n !== 0);
      const [across, along] = [(axis + 1) % 3, (axis + 2) % 3];
      const corner = (a: number, b: number) => {
        const point: Point = [...block];
        point[axis] += direction[axis] / 2;
        point[across] += a / 2;
        point[along] += b / 2;
        return onBed(point);
      };
      const corners = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
      // The order of the corners tells a slicer which side is outside.
      if (direction[axis] < 0) corners.reverse();
      const [a, b, c, d] = corners;
      return [
        [a, b, c],
        [a, c, d],
      ];
    }),
  );
}

/**
 * Blocks that meet only along an edge would print as a hairline and confuse slicers. Each such edge gets a thin bead
 * on both open sides. Relics without one keep their large blocks, which makes a much smaller file.
 */
function withBeads(relic: Blocks): { blocks: Blocks; size: number } {
  const beads = [...relic.values()].flatMap((block) => beadsBeside(relic, block));
  if (!beads.length) return { blocks: relic, size: BLOCK_MM };

  const steps = [...Array(SPLIT).keys()];
  const small = [...relic.values()].flatMap(([x, y, z]) =>
    steps.flatMap((i) =>
      steps.flatMap((j) => steps.map((k): Position => [x * SPLIT + i, y * SPLIT + j, z * SPLIT + k])),
    ),
  );
  const blocks = new Map([...small, ...beads].map((position) => [blockId(position), position]));
  return { blocks, size: BLOCK_MM / SPLIT };
}

const PLANES = [
  [0, 1],
  [0, 2],
  [1, 2],
];

function beadsBeside(relic: Blocks, block: Position): Position[] {
  const isSolid = (moves: [axis: number, by: number][]) => {
    const spot: Point = [...block];
    for (const [axis, by] of moves) spot[axis] += by;
    return relic.has(blockId(spot));
  };
  return PLANES.flatMap(([a, b]) =>
    [1, -1].flatMap((side) => {
      const touchesOnlyAtEdge =
        isSolid([[a, 1], [b, side]]) && !isSolid([[a, 1]]) && !isSolid([[b, side]]);
      if (!touchesOnlyAtEdge) return [];
      const lengthwise = 3 - a - b;
      return [...Array(SPLIT).keys()].flatMap((i): Position[] => {
        const start = block.map((n) => n * SPLIT) as Point;
        start[lengthwise] += i;
        const beyondA: Point = [...start];
        beyondA[a] += SPLIT;
        beyondA[b] += side > 0 ? SPLIT - 1 : 0;
        const beyondB: Point = [...start];
        beyondB[a] += SPLIT - 1;
        beyondB[b] += side > 0 ? SPLIT : -1;
        return [beyondA, beyondB];
      });
    }),
  );
}

function extent(blocks: Blocks): Point {
  const count = (axis: 0 | 1 | 2) => Math.max(...[...blocks.values()].map((block) => block[axis])) + 1;
  return [count(0), count(1), count(2)];
}

function normalOf([a, b, c]: Triangle): Point {
  const [ux, uy, uz] = b.map((n, i) => n - a[i]);
  const [vx, vy, vz] = c.map((n, i) => n - a[i]);
  const normal: Point = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const length = Math.hypot(...normal);
  return normal.map((n) => n / length) as Point;
}
