import { type BlockId, type FaceId, type Mold, type Position, blockId, faceId, neighbor } from './blocks';

/** Tipping puts a new side up. */
export type Tip = 'left' | 'right' | 'toward' | 'away';
/** Turning spins the mold on its base, so the same side stays up. */
export type Turn = 'turnLeft' | 'turnRight';
export type Move = Tip | Turn;

/** Holes while the player is still choosing them. */
export interface PlannedHoles {
  readonly pour: BlockId | null;
  readonly vents: readonly BlockId[];
}
export const NO_HOLES: PlannedHoles = { pour: null, vents: [] };

const QUARTER_TURN: Record<Move, (p: Position) => Position> = {
  left: ([x, y, z]) => [-y, x, z],
  right: ([x, y, z]) => [y, -x, z],
  toward: ([x, y, z]) => [x, -z, y],
  away: ([x, y, z]) => [x, z, -y],
  turnLeft: ([x, y, z]) => [z, y, -x],
  turnRight: ([x, y, z]) => [-z, y, x],
};

export const isTurn = (move: Move): move is Turn => move === 'turnLeft' || move === 'turnRight';

/** Moves the mold and its holes together. Tipping clears the holes; turning keeps them. */
export function moveMold(mold: Mold, holes: PlannedHoles, move: Move): { mold: Mold; holes: PlannedHoles } {
  const rotate = QUARTER_TURN[move];
  const rotated = [...mold.hollow.values()].map(rotate);
  const lowest = (axis: 0 | 1 | 2) => Math.min(...rotated.map((p) => p[axis]));
  // Slide everything back so the lowest block in each direction sits at 0.
  const backToZero: Position = [-lowest(0), -lowest(1), -lowest(2)];

  const hollow = new Map<BlockId, Position>();
  const newIds = new Map<BlockId, BlockId>();
  const engraved = new Set<FaceId>();
  for (const [oldId, oldPosition] of mold.hollow) {
    const position = neighbor(rotate(oldPosition), backToZero);
    hollow.set(blockId(position), position);
    newIds.set(oldId, blockId(position));
  }
  for (const face of mold.engraved) {
    const [block, direction] = face.split('|').map(toPosition);
    engraved.add(faceId(neighbor(rotate(block), backToZero), rotate(direction)));
  }

  const follow = (id: BlockId) => {
    const newId = newIds.get(id);
    if (!newId) throw new Error(`There is no hollow block at ${id}.`);
    return newId;
  };
  const kept: PlannedHoles = isTurn(move)
    ? { pour: holes.pour && follow(holes.pour), vents: holes.vents.map(follow) }
    : NO_HOLES;
  return { mold: { hollow, engraved }, holes: kept };
}

function toPosition(id: string): Position {
  const [x, y, z] = id.split(',').map(Number);
  return [x, y, z];
}
