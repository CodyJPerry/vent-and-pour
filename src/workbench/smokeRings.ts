import { type BlockId, type Mold, positionOf } from '../rules/blocks';
import { drillTarget } from '../rules/drilling';
import type { DeadEnd } from '../rules/smoke';

/**
 * The column that carries each dead end's ring on top of the stone: the one nearest its middle, and never one that
 * already has a ring, so two dead ends never look like one.
 */
export function ringBlocks(mold: Mold, ends: readonly DeadEnd[]): BlockId[] {
  const used = new Set<BlockId>();
  const rings = new Map<DeadEnd, BlockId>();
  const isTopOfColumn = (id: BlockId) => drillTarget(mold, id) === id;
  // Ends with fewer columns to choose from pick first.
  const choices = ends.map((end) => {
    const tops = end.filter(isTopOfColumn);
    return { end, columns: nearestMiddleFirst(mold, tops.length ? tops : end) };
  });
  for (const { end, columns } of choices.sort((a, b) => a.columns.length - b.columns.length)) {
    const block = columns.find((id) => !used.has(drillTarget(mold, id))) ?? columns[0];
    used.add(drillTarget(mold, block));
    rings.set(end, block);
  }
  return ends.map((end) => rings.get(end)!);
}

function nearestMiddleFirst(mold: Mold, blocks: readonly BlockId[]): BlockId[] {
  const at = (id: BlockId) => positionOf(mold.hollow, id);
  const middle = (axis: 0 | 2) => blocks.reduce((sum, id) => sum + at(id)[axis], 0) / blocks.length;
  const [x, z] = [middle(0), middle(2)];
  const fromMiddle = (id: BlockId) => Math.hypot(at(id)[0] - x, at(id)[2] - z);
  return [...blocks].sort((a, b) => fromMiddle(a) - fromMiddle(b));
}
