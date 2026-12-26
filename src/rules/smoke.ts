import { type BlockId, type Blocks, type Position, SIDEWAYS, UP, blockId, neighbor, positionOf, spread } from './blocks';
import type { PlannedHoles } from './moving';

/** Hollow blocks at one height, joined sideways, with no way up from any of them. Air gathers here. */
export type DeadEnd = readonly BlockId[];

const blockAbove = (hollow: Blocks, id: BlockId): BlockId | null => {
  const above = blockId(neighbor(positionOf(hollow, id), UP));
  return hollow.has(above) ? above : null;
};

export function deadEnds(hollow: Blocks): DeadEnd[] {
  const seen = new Set<BlockId>();
  const found: DeadEnd[] = [];
  for (const start of hollow.keys()) {
    if (seen.has(start)) continue;
    const level = [...spread(hollow, [start], SIDEWAYS).keys()];
    level.forEach((id) => seen.add(id));
    if (level.every((id) => !blockAbove(hollow, id))) found.push(level);
  }
  return found;
}

/** Dead ends with no hole in them. Each one will trap air. */
export function closedDeadEnds(hollow: Blocks, holes: PlannedHoles): DeadEnd[] {
  return deadEnds(hollow).filter((end) => !end.some((id) => id === holes.pour || holes.vents.includes(id)));
}

/** The way smoke climbs from a block: up when it can, otherwise sideways to the nearest way up. */
export function smokePath(hollow: Blocks, from: BlockId): BlockId[] {
  const path = [from];
  for (;;) {
    const here = path[path.length - 1];
    const above = blockAbove(hollow, here);
    if (above) {
      path.push(above);
      continue;
    }
    const steps = spread(hollow, [here], SIDEWAYS);
    const wayUp = [...steps.keys()].find((id) => blockAbove(hollow, id));
    if (!wayUp) return path;
    path.push(...sidewaysPath(hollow, steps, wayUp));
  }
}

/** Walks back from `to`, one step closer to the start each time. Leaves out the start itself. */
function sidewaysPath(hollow: Blocks, steps: ReadonlyMap<BlockId, number>, to: BlockId): BlockId[] {
  const path = [to];
  for (let count = steps.get(to)! - 1; count > 1; count--) {
    const position: Position = positionOf(hollow, path[0]);
    const closer = SIDEWAYS.map((direction) => blockId(neighbor(position, direction)));
    path.unshift(closer.find((id) => steps.get(id) === count)!);
  }
  return path;
}
