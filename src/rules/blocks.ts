/** Column, height, row. Up is always +y: tipping moves the blocks, never the axes. */
export type Position = readonly [x: number, y: number, z: number];
/** A position written as "x,y,z", so it can be a map key. */
export type BlockId = string;
/** One face of one block, written as "x,y,z|direction". */
export type FaceId = string;
export type Blocks = ReadonlyMap<BlockId, Position>;

/** A relic-shaped hollow inside solid stone. */
export interface Mold {
  readonly hollow: Blocks;
  readonly engraved: ReadonlySet<FaceId>;
}

export const UP: Position = [0, 1, 0];
export const DOWN: Position = [0, -1, 0];
export const SIDEWAYS: readonly Position[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
];
export const ALL_DIRECTIONS: readonly Position[] = [UP, DOWN, ...SIDEWAYS];

export const blockId = (position: Position): BlockId => position.join(',');

export const faceId = (block: Position, direction: Position): FaceId =>
  `${blockId(block)}|${blockId(direction)}`;

export const neighbor = (block: Position, direction: Position): Position => [
  block[0] + direction[0],
  block[1] + direction[1],
  block[2] + direction[2],
];

export function positionOf(blocks: Blocks, id: BlockId): Position {
  const position = blocks.get(id);
  if (!position) throw new Error(`There is no hollow block at ${id}.`);
  return position;
}

/** Steps from the starting blocks to every block they connect to. A starting block counts as 1. */
export function spread(
  blocks: Blocks,
  starts: readonly BlockId[],
  directions: readonly Position[],
): Map<BlockId, number> {
  const steps = new Map<BlockId, number>();
  for (const start of starts) {
    positionOf(blocks, start);
    steps.set(start, 1);
  }
  // Blocks added inside the loop are visited later, nearest first, so each count is the shortest.
  for (const [id, count] of steps) {
    for (const direction of directions) {
      const next = blockId(neighbor(positionOf(blocks, id), direction));
      if (blocks.has(next) && !steps.has(next)) steps.set(next, count + 1);
    }
  }
  return steps;
}
