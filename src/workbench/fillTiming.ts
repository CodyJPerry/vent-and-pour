import type { BlockId, Mold } from '../rules/blocks';
import { positionOf } from '../rules/blocks';
import type { PourResult } from '../rules/pour';

const FIRST_METAL = 0.5;
const PER_LAYER = 0.3;
const PER_BLOCK_TRAVELED = 0.035;
/** How long the finished pour holds before the result shows. */
const HOLD = 0.9;
const REDUCED_MOTION_SECONDS = 0.15;

/** Seconds one block takes to fill. */
export const FILL_SECONDS = 0.3;
/** Seconds the metal takes to lose its glow. */
export const COOL_SECONDS = 3;

/** Seconds after the pour starts at which a block begins to fill. Low blocks fill first. */
export function fillStart(mold: Mold, result: PourResult, block: BlockId): number {
  const layer = positionOf(mold.hollow, block)[1];
  return FIRST_METAL + layer * PER_LAYER + (result.distance.get(block) ?? 0) * PER_BLOCK_TRAVELED;
}

/** Seconds from pressing Pour to the last block being full. */
export function fillingSeconds(mold: Mold, result: PourResult): number {
  return Math.max(0, ...result.filled.map((block) => fillStart(mold, result, block))) + FILL_SECONDS;
}

/** Seconds from pressing Pour to seeing the result. */
export function pourSeconds(mold: Mold, result: PourResult, reducedMotion: boolean): number {
  return reducedMotion ? REDUCED_MOTION_SECONDS : fillingSeconds(mold, result) + HOLD;
}
