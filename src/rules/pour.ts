import { ALL_DIRECTIONS, type BlockId, type Blocks, DOWN, SIDEWAYS, spread } from './blocks';

export type Metal = 'bronze' | 'iron';

/** How many blocks each metal can travel before it sets, counting the pour hole's own block. */
export const FLOW_LIMIT: Record<Metal, number> = { bronze: Infinity, iron: 9 };

export interface Holes {
  readonly pour: BlockId;
  readonly vents: readonly BlockId[];
}

export interface PourResult {
  readonly ok: boolean;
  readonly filled: readonly BlockId[];
  /** Blocks whose air had no way up and out. */
  readonly trappedAir: readonly BlockId[];
  /** Blocks too far from the pour hole, where the metal set before arriving. */
  readonly setShort: readonly BlockId[];
  readonly distance: ReadonlyMap<BlockId, number>;
}

/** Shortest path through the hollow from the pour hole. Vents add no metal. */
export const distanceFromPour = (hollow: Blocks, pour: BlockId) =>
  spread(hollow, [pour], ALL_DIRECTIONS);

/** Blocks the metal can't reach before it sets. */
export function blocksTooFar(hollow: Blocks, pour: BlockId, metal: Metal): BlockId[] {
  const distance = distanceFromPour(hollow, pour);
  return [...hollow.keys()].filter((id) => (distance.get(id) ?? Infinity) > FLOW_LIMIT[metal]);
}

/** Air rises, so walking back from the holes goes down or sideways, never up. */
const blocksThatVent = (hollow: Blocks, holes: Holes) =>
  spread(hollow, [holes.pour, ...holes.vents], [DOWN, ...SIDEWAYS]);

export function pourMetal(hollow: Blocks, holes: Holes, metal: Metal): PourResult {
  const vented = blocksThatVent(hollow, holes);
  const distance = distanceFromPour(hollow, holes.pour);
  const filled: BlockId[] = [];
  const trappedAir: BlockId[] = [];
  const setShort: BlockId[] = [];

  for (const id of hollow.keys()) {
    const tooFar = (distance.get(id) ?? Infinity) > FLOW_LIMIT[metal];
    // A block with both problems counts as trapped air.
    if (!vented.has(id)) trappedAir.push(id);
    else if (tooFar) setShort.push(id);
    else filled.push(id);
  }
  const ok = trappedAir.length === 0 && setShort.length === 0;
  return { ok, filled, trappedAir, setShort, distance };
}
