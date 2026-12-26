import { type BlockId, type Mold, UP, blockId, faceId, positionOf } from './blocks';

export type DrillCheck = 'open' | 'engraved';

/** A drill goes straight down and stops at the highest hollow block in the column. */
export function drillTarget(mold: Mold, id: BlockId): BlockId {
  const [column, , row] = positionOf(mold.hollow, id);
  let highest = positionOf(mold.hollow, id);
  for (const block of mold.hollow.values()) {
    const sameColumn = block[0] === column && block[2] === row;
    if (sameColumn && block[1] > highest[1]) highest = block;
  }
  return blockId(highest);
}

/** The one block each column offers to a drill, engraved or not. */
export function drillTargets(mold: Mold): BlockId[] {
  return [...new Set([...mold.hollow.keys()].map((id) => drillTarget(mold, id)))];
}

/** Whether the drill can open a block that `drillTarget` returned. */
export function checkDrill(mold: Mold, target: BlockId): DrillCheck {
  return mold.engraved.has(faceId(positionOf(mold.hollow, target), UP)) ? 'engraved' : 'open';
}
