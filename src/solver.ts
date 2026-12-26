import type { Relic } from './relics';
import type { BlockId, Mold } from './rules/blocks';
import { checkDrill, drillTargets } from './rules/drilling';
import { type Move, NO_HOLES, moveMold } from './rules/moving';
import { type Holes, pourMetal } from './rules/pour';

/** The moves that bring each of the six sides to the top. */
export const SIDES: readonly (readonly Move[])[] = [
  [],
  ['left'],
  ['right'],
  ['toward'],
  ['away'],
  ['left', 'left'],
];

export interface SideReport {
  readonly moves: readonly Move[];
  readonly tried: number;
  readonly winning: readonly Holes[];
}

/** Tries every drilling the rules allow, from all six sides. */
export function solve(relic: Relic): SideReport[] {
  return SIDES.map((moves) => {
    const mold = moves.reduce((current, move) => moveMold(current, NO_HOLES, move).mold, relic.mold);
    const drillings = allDrillings(mold, relic.vents);
    const winning = drillings.filter((holes) => pourMetal(mold.hollow, holes, relic.metal).ok);
    return { moves, tried: drillings.length, winning };
  });
}

export function allDrillings(mold: Mold, ventLimit: number): Holes[] {
  const open = drillTargets(mold).filter((id) => checkDrill(mold, id) === 'open');
  return open.flatMap((pour) => {
    const others = open.filter((id) => id !== pour);
    return choicesUpTo(others, ventLimit).map((vents) => ({ pour, vents }));
  });
}

/** Every way to pick at most `limit` items, ignoring order. */
function choicesUpTo(items: readonly BlockId[], limit: number): BlockId[][] {
  if (limit === 0) return [[]];
  const starting = items.flatMap((item, i) =>
    choicesUpTo(items.slice(i + 1), limit - 1).map((rest) => [item, ...rest]),
  );
  return [[], ...starting];
}
