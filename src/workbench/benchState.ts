import type { Relic } from '../relics';
import { type BlockId, type Mold, positionOf } from '../rules/blocks';
import { checkDrill, drillTarget, drillTargets } from '../rules/drilling';
import { type Move, NO_HOLES, type PlannedHoles, moveMold } from '../rules/moving';
import { type PourResult, pourMetal } from '../rules/pour';

export type Phase = 'planning' | 'failed' | 'cast';

export interface Workbench {
  readonly relic: Relic;
  readonly mold: Mold;
  readonly holes: PlannedHoles;
  /** The front row of stone still standing. At `rowsDeep(mold)` the front wall is on and the stone is whole. */
  readonly cut: number;
  /** The spot chosen with the arrow keys. */
  readonly cursor: BlockId | null;
  readonly phase: Phase;
  readonly result: PourResult | null;
  /** Why something just happened, or why it didn't. */
  readonly note: string;
  /** The count makes two identical moves in a row look different to the animation. */
  readonly lastMove: { readonly move: Move; readonly count: number } | null;
}

export type Action =
  | { type: 'tap'; block: BlockId }
  | { type: 'move'; move: Move }
  | { type: 'cut'; row: number }
  | { type: 'cutBy'; rows: number }
  | { type: 'moveCursor'; columns: number; rows: number }
  | { type: 'tapCursor' }
  | { type: 'pour' }
  | { type: 'startAgain' };

export function moldSize(mold: Mold): [columns: number, height: number, rows: number] {
  const positions = [...mold.hollow.values()];
  const count = (axis: 0 | 1 | 2) => Math.max(...positions.map((p) => p[axis])) + 1;
  return [count(0), count(1), count(2)];
}
export const rowsDeep = (mold: Mold) => moldSize(mold)[2];
const middleRow = (mold: Mold) => Math.floor(rowsDeep(mold) / 2);

export const openWorkbench = (relic: Relic): Workbench => ({
  relic,
  mold: relic.mold,
  holes: NO_HOLES,
  cut: middleRow(relic.mold),
  cursor: null,
  phase: 'planning',
  result: null,
  note: '',
  lastMove: null,
});

/** Every change to the workbench. Actions run one after another, so quick taps never see old state. */
export function workbenchReducer(bench: Workbench, action: Action): Workbench {
  if (action.type === 'startAgain') return openWorkbench(bench.relic);
  if (bench.phase === 'cast') return bench;
  switch (action.type) {
    case 'tap':
      return tap(bench, action.block);
    case 'tapCursor':
      return bench.cursor ? tap(bench, bench.cursor) : bench;
    case 'move':
      return move(bench, action.move);
    case 'cut':
      return cutTo(bench, action.row);
    case 'cutBy':
      return cutTo(bench, bench.cut + action.rows);
    case 'moveCursor':
      return moveCursor(bench, action.columns, action.rows);
    case 'pour':
      return pour(bench);
  }
}

/** Drills a spot, or fills it in again if it's already a hole. */
function tap(bench: Workbench, block: BlockId): Workbench {
  const target = drillTarget(bench.mold, block);
  const { pour: pourHole, vents } = bench.holes;
  const next = { ...replan(bench), cursor: target, cut: cutShowing(bench, target) };
  const withHoles = (holes: PlannedHoles) => ({ ...next, holes });

  if (pourHole === target) return withHoles({ pour: null, vents });
  if (vents.includes(target)) {
    return withHoles({ pour: pourHole, vents: vents.filter((vent) => vent !== target) });
  }
  if (checkDrill(bench.mold, target) === 'engraved') {
    return { ...next, note: 'That side is engraved, so it can’t be drilled. Pick another spot or tip the mold.' };
  }
  if (!pourHole) return withHoles({ pour: target, vents });
  if (vents.length < bench.relic.vents) return withHoles({ pour: pourHole, vents: [...vents, target] });
  return { ...next, note: noHolesLeft(bench.relic.vents) };
}

function noHolesLeft(ventLimit: number): string {
  if (ventLimit === 0) return 'This mold takes a pour hole and no vents. Select the hole to take it out.';
  const used = ventLimit === 1 ? 'your vent' : `all ${ventLimit} vents`;
  return `You have used ${used}. Select a hole to take it out.`;
}

function move(bench: Workbench, step: Move): Workbench {
  const { mold, holes } = moveMold(bench.mold, bench.holes, step);
  const lostHoles = bench.holes.pour !== holes.pour && holes.pour === null;
  const lostVents = bench.holes.vents.length > holes.vents.length;
  return {
    ...replan(bench),
    mold,
    holes,
    cut: middleRow(mold),
    cursor: null,
    note: lostHoles || lostVents ? 'A new side is up, so the old holes are gone.' : '',
    lastMove: { move: step, count: (bench.lastMove?.count ?? 0) + 1 },
  };
}

function cutTo(bench: Workbench, row: number): Workbench {
  const cut = Math.min(rowsDeep(bench.mold), Math.max(0, row));
  return cut === bench.cut ? bench : { ...bench, cut };
}

/** Moves to the closest drill spot in one direction, preferring spots straight ahead. */
function moveCursor(bench: Workbench, columns: number, rows: number): Workbench {
  const targets = drillTargets(bench.mold);
  let next = bench.cursor ?? targets[0];
  if (bench.cursor) {
    const [fromColumn, , fromRow] = positionOf(bench.mold.hollow, bench.cursor);
    let shortest = Infinity;
    for (const target of targets) {
      const [column, , row] = positionOf(bench.mold.hollow, target);
      const ahead = (column - fromColumn) * columns + (row - fromRow) * rows;
      const aside = Math.abs((column - fromColumn) * rows) + Math.abs((row - fromRow) * columns);
      const detour = ahead + aside * 3;
      if (ahead > 0 && detour < shortest) [shortest, next] = [detour, target];
    }
  }
  const engraved = checkDrill(bench.mold, next) === 'engraved';
  return {
    ...replan(bench),
    cursor: next,
    cut: cutShowing(bench, next),
    note: engraved ? 'Engraved: can’t be drilled.' : '',
  };
}

function pour(bench: Workbench): Workbench {
  const { pour: pourHole, vents } = bench.holes;
  if (bench.phase !== 'planning' || !pourHole) return bench;
  const result = pourMetal(bench.mold.hollow, { pour: pourHole, vents }, bench.relic.metal);
  return { ...bench, phase: result.ok ? 'cast' : 'failed', result, note: '', cursor: null };
}

/** Back to choosing holes, which are kept. */
const replan = (bench: Workbench): Workbench => ({ ...bench, phase: 'planning', result: null, note: '' });

/** Leaves the cut alone unless the block's row has been cut away. */
const cutShowing = (bench: Workbench, block: BlockId) =>
  Math.max(bench.cut, positionOf(bench.mold.hollow, block)[2]);

export function statusText(bench: Workbench): string {
  const { result, relic, holes } = bench;
  if (bench.phase === 'cast') return `The pour worked. ${relic.name} is cast.`;
  if (bench.phase === 'failed' && result) {
    const reasons = ['The pour failed.'];
    if (result.trappedAir.length) {
      reasons.push(`Trapped air kept the metal out of ${blocks(result.trappedAir.length)}. It needs a way up and out.`);
    }
    if (result.setShort.length) {
      reasons.push(`The iron set ${blocks(result.setShort.length)} short. Pour closer to the far end.`);
    }
    return reasons.join(' ');
  }
  if (bench.note) return bench.note;
  if (!holes.pour) return 'Look inside, then pick where to pour.';
  if (holes.vents.length < relic.vents) return 'Now pick where the air gets out, or pour as it is.';
  return 'Holes are drilled. Pour when you’re ready.';
}
const blocks = (count: number) => `${count} ${count === 1 ? 'block' : 'blocks'}`;
