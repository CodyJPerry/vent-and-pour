import type { Relic } from '../relics';
import { type BlockId, type Mold, positionOf } from '../rules/blocks';
import { checkDrill, drillTarget, drillTargets } from '../rules/drilling';
import { type Move, NO_HOLES, type PlannedHoles, isTurn, moveMold } from '../rules/moving';
import { type PourResult, pourMetal } from '../rules/pour';

/** While pouring, the result is already known but not yet shown. */
export type Phase = 'planning' | 'pouring' | 'failed' | 'cast';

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
  /** Pours since the mold was opened. Null for a relic cast before the game counted them. */
  readonly pours: number | null;
  /** `rising` until the mold turns: after that only the marks are left. */
  readonly smoke: 'none' | 'rising' | 'settled';
  /** Why something just happened, or why it didn't. */
  readonly note: string;
  /** Drills refused so far. Counted because the same refusal twice looks like no change. */
  readonly refusals: number;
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
  | { type: 'toggleSmoke' }
  | { type: 'pour' }
  | { type: 'finishPour' }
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
  pours: 0,
  smoke: 'none',
  note: '',
  refusals: 0,
  lastMove: null,
});

/** A relic that was cast on an earlier visit. It has no `result`, because nothing was just poured. */
export const openFinished = (relic: Relic, pours: number | null): Workbench => ({
  ...openWorkbench(relic),
  phase: 'cast',
  pours,
});

/** Every change to the workbench. Actions run one after another, so quick taps never see old state. */
export function workbenchReducer(bench: Workbench, action: Action): Workbench {
  if (bench.phase === 'pouring') return action.type === 'finishPour' ? finishPour(bench) : bench;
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
    case 'toggleSmoke':
      return { ...replan(bench), smoke: isSmokeShowing(bench) ? 'none' : 'rising' };
    case 'pour':
      return pour(bench);
    case 'finishPour':
      return bench;
  }
}

/** Drills a spot, or fills it in again if it's already a hole. */
function tap(bench: Workbench, block: BlockId): Workbench {
  const target = drillTarget(bench.mold, block);
  const { pour: pourHole, vents } = bench.holes;
  const next = { ...replan(bench), cursor: target, cut: cutShowing(bench, target) };
  const withHoles = (holes: PlannedHoles) => ({ ...next, holes });
  const refuse = (note: string) => ({ ...next, note, refusals: bench.refusals + 1 });

  if (pourHole === target) return withHoles({ pour: null, vents });
  if (vents.includes(target)) {
    return withHoles({ pour: pourHole, vents: vents.filter((vent) => vent !== target) });
  }
  if (checkDrill(bench.mold, target) === 'engraved') {
    return refuse('That side is engraved, so it can’t be drilled. Pick another spot or tip the mold.');
  }
  if (!pourHole) return withHoles({ pour: target, vents });
  if (vents.length < bench.relic.vents) return withHoles({ pour: pourHole, vents: [...vents, target] });
  return refuse(noHolesLeft(bench.relic.vents));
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
    smoke: isTurn(step) && bench.smoke !== 'none' ? 'settled' : 'none',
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
  return { ...bench, phase: 'pouring', result, pours: (bench.pours ?? 0) + 1, note: '', cursor: null };
}

function finishPour(bench: Workbench): Workbench {
  const { result, mold } = bench;
  if (!result) return bench;
  if (result.ok) return { ...bench, phase: 'cast' };
  return { ...bench, phase: 'failed', cut: worstRow(mold, [...result.trappedAir, ...result.setShort]) };
}

/** The row with the most blocks the metal didn't fill. */
function worstRow(mold: Mold, unfilled: readonly BlockId[]): number {
  const rows = unfilled.map((id) => positionOf(mold.hollow, id)[2]);
  const countIn = (row: number) => rows.filter((other) => other === row).length;
  return rows.reduce((worst, row) => (countIn(row) > countIn(worst) ? row : worst));
}

/** A failed pour hides the smoke marks behind its own until the player changes something. */
export const isSmokeShowing = (bench: Workbench) => bench.smoke !== 'none' && bench.phase === 'planning';

/** Back to choosing holes, which are kept. */
const replan = (bench: Workbench): Workbench => ({ ...bench, phase: 'planning', result: null, note: '' });

/** Leaves the cut alone unless the block's row has been cut away. */
const cutShowing = (bench: Workbench, block: BlockId) =>
  Math.max(bench.cut, positionOf(bench.mold.hollow, block)[2]);
