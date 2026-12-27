// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { type Relic, moldFrom } from '../relics';
import { type Action, isSmokeShowing, openWorkbench, rowsDeep, workbenchReducer } from './benchState';
import { statusText } from './statusText';

const relic = (changes: Partial<Relic> = {}): Relic => ({
  id: 'test',
  name: 'The Test',
  tier: 'Easy',
  commission: 'Make it well.',
  customer: 'A tester',
  metal: 'bronze',
  vents: 1,
  mold: moldFrom([['###']]),
  ...changes,
});
const play = (start: Relic, ...actions: Action[]) => actions.reduce(workbenchReducer, openWorkbench(start));
const tap = (block: string): Action => ({ type: 'tap', block });
const move = (step: 'left' | 'away' | 'turnLeft'): Action => ({ type: 'move', move: step });
const cut = (row: number): Action => ({ type: 'cut', row });
const startPour: Action = { type: 'pour' };
const finishPour: Action = { type: 'finishPour' };
const pour = [startPour, finishPour];
const smoke: Action = { type: 'toggleSmoke' };

describe('drilling', () => {
  test('the first tap drills the pour hole and the next one drills a vent', () => {
    expect(play(relic(), tap('0,0,0'), tap('2,0,0')).holes).toEqual({ pour: '0,0,0', vents: ['2,0,0'] });
  });

  test('tapping a hole fills it in and keeps the others', () => {
    const drilled = [tap('0,0,0'), tap('2,0,0')];
    expect(play(relic(), ...drilled, tap('0,0,0')).holes).toEqual({ pour: null, vents: ['2,0,0'] });
    expect(play(relic(), ...drilled, tap('2,0,0')).holes).toEqual({ pour: '0,0,0', vents: [] });
  });

  test('tapping deep in the hollow drills the top of its column', () => {
    const tall = relic({ mold: moldFrom([['#'], ['#'], ['#']]) });
    expect(play(tall, tap('0,0,0')).holes.pour).toBe('0,2,0');
  });

  test('an engraved top refuses the drill, says why and keeps the holes', () => {
    const engraved = relic({ mold: moldFrom([['###']], ['top']) });
    const bench = play(engraved, tap('0,0,0'));
    expect(bench.holes.pour).toBeNull();
    expect(statusText(bench)).toContain('engraved');
  });

  test('too many holes are refused with a reason', () => {
    const bench = play(relic(), tap('0,0,0'), tap('1,0,0'), tap('2,0,0'));
    expect(bench.holes).toEqual({ pour: '0,0,0', vents: ['1,0,0'] });
    expect(statusText(bench)).toContain('You have used your vent');
    expect(statusText(play(relic({ vents: 0 }), tap('0,0,0'), tap('1,0,0')))).toContain('no vents');
  });
});

describe('moving', () => {
  test('tipping clears the holes and says so', () => {
    const bench = play(relic(), tap('0,0,0'), tap('2,0,0'), move('left'));
    expect(bench.holes).toEqual({ pour: null, vents: [] });
    expect(statusText(bench)).toBe('A new side is up, so the old holes are gone.');
  });

  test('tipping says so when only a vent was left', () => {
    expect(play(relic(), tap('0,0,0'), tap('2,0,0'), tap('0,0,0'), move('left')).note).not.toBe('');
  });

  test('tipping with no holes says nothing', () => {
    expect(play(relic(), move('left')).note).toBe('');
  });

  test('turning keeps both holes on the same blocks', () => {
    const turned = play(relic(), tap('0,0,0'), tap('2,0,0'), move('turnLeft'));
    expect(turned.holes).toEqual({ pour: '0,0,2', vents: ['0,0,0'] });
    expect(turned.note).toBe('');
  });

  test('the same move twice counts as two moves', () => {
    expect(play(relic(), move('left'), move('left')).lastMove).toEqual({ move: 'left', count: 2 });
  });
});

describe('cutting', () => {
  const deep = relic({ mold: moldFrom([['#', '#', '#', '#']]) });

  test('opens at the middle row, and again after every move', () => {
    expect(openWorkbench(deep).cut).toBe(2);
    expect(play(deep, cut(0), move('left')).cut).toBe(2);
  });

  test('stops at the back row and at the whole stone', () => {
    expect(play(deep, cut(-3)).cut).toBe(0);
    expect(play(deep, cut(99)).cut).toBe(rowsDeep(deep.mold));
    expect(play(deep, { type: 'cutBy', rows: -1 }).cut).toBe(1);
  });

  test.each([
    ['the pour hole', []],
    ['a vent', [tap('0,0,0')]],
  ])('drilling %s into a hidden row moves the cut to that row', (_, before) => {
    expect(play(deep, ...before, cut(0), tap('0,0,3')).cut).toBe(3);
  });

  test('drilling a row that is already showing leaves the cut alone', () => {
    expect(play(deep, cut(3), tap('0,0,1')).cut).toBe(3);
  });

  test('choosing a hidden spot with the keyboard brings its row into view', () => {
    const down: Action = { type: 'moveCursor', columns: 0, rows: 1 };
    const bench = play(deep, tap('0,0,0'), cut(0), down);
    expect(bench).toMatchObject({ cursor: '0,0,1', cut: 1 });
  });
});

describe('choosing a spot with the keyboard', () => {
  const right: Action = { type: 'moveCursor', columns: 1, rows: 0 };

  test('starts at the first spot, moves on and stops at the edge', () => {
    expect(play(relic(), right).cursor).toBe('0,0,0');
    expect(play(relic(), right, right).cursor).toBe('1,0,0');
    expect(play(relic(), right, right, right, right, right).cursor).toBe('2,0,0');
  });

  test('drills the chosen spot, and does nothing before one is chosen', () => {
    expect(play(relic(), right, right, { type: 'tapCursor' }).holes.pour).toBe('1,0,0');
    expect(play(relic(), { type: 'tapCursor' }).holes.pour).toBeNull();
  });
});

describe('pouring', () => {
  /** Two towers joined at the bottom, so each top traps air unless it has a hole. */
  const towers = relic({ mold: moldFrom([['#.#'], ['###']]) });

  test('needs a pour hole', () => {
    expect(play(towers, ...pour).phase).toBe('planning');
  });

  test('a good pour casts the relic and stops more changes', () => {
    const cast = play(towers, tap('0,1,0'), tap('2,1,0'), ...pour);
    expect(cast.phase).toBe('cast');
    expect(statusText(cast)).toBe('The pour worked. The Test is cast.');
    expect(play(towers, tap('0,1,0'), tap('2,1,0'), ...pour, move('left'), tap('0,1,0'))).toEqual(cast);
  });

  test('a cast relic can be started again', () => {
    expect(play(towers, tap('0,1,0'), tap('2,1,0'), ...pour, { type: 'startAgain' })).toEqual(openWorkbench(towers));
  });

  test('trapped air fails the ...pour, counts the blocks and keeps the holes', () => {
    const failed = play(towers, tap('0,1,0'), ...pour);
    expect(failed).toMatchObject({ phase: 'failed', holes: { pour: '0,1,0', vents: [] } });
    expect(statusText(failed)).toBe(
      'The pour failed. Trapped air kept the metal out of 1 block. It needs a way up and out.',
    );
    expect(play(towers, tap('0,1,0'), ...pour, tap('2,1,0'), ...pour).phase).toBe('cast');
  });

  test('iron that sets early fails the pour and counts the blocks', () => {
    const long = relic({ metal: 'iron', mold: moldFrom([['###########']]) });
    expect(statusText(play(long, tap('0,0,0'), ...pour))).toBe(
      'The pour failed. The iron set 2 blocks short. Pour closer to the far end.',
    );
  });

  test('nothing gives away the result or changes while the metal is pouring', () => {
    const pouring = play(towers, tap('0,1,0'), startPour);
    expect(pouring.phase).toBe('pouring');
    expect(statusText(pouring)).toBe('Pouring. Watch where the metal climbs.');
    const meddling: Action[] = [tap('2,1,0'), move('left'), cut(0), smoke, startPour, { type: 'startAgain' }];
    expect(meddling.reduce(workbenchReducer, pouring)).toBe(pouring);
  });

  test('a failed pour opens the cut at the row with the most unfilled blocks', () => {
    // Row 0 has one closed tower, row 2 has two.
    const rows = relic({ mold: moldFrom([['#..', '...', '.##'], ['###', '#..', '###']]) });
    const failed = play(rows, tap('1,0,0'), cut(0), ...pour);
    expect(failed.cut).toBe(2);
    expect(failed.holes.pour).toBe('1,0,0');
  });

  test('both problems are reported together', () => {
    const long = relic({ metal: 'iron', mold: moldFrom([['.........#'], ['##########']]) });
    const text = statusText(play(long, tap('0,0,0'), ...pour));
    expect(text).toContain('out of 1 block.');
    expect(text).toContain('set 1 block short');
  });
});

describe('smoke', () => {
  const towers = relic({ mold: moldFrom([['#.#'], ['###']]) });

  test('turns on, and off again', () => {
    expect(isSmokeShowing(openWorkbench(towers))).toBe(false);
    expect(isSmokeShowing(play(towers, smoke))).toBe(true);
    expect(isSmokeShowing(play(towers, smoke, smoke))).toBe(false);
  });

  test('stays when the mold turns and clears when it tips', () => {
    expect(play(towers, smoke, move('turnLeft')).smoke).toBe('settled');
    expect(play(towers, move('turnLeft')).smoke).toBe('none');
    expect(play(towers, smoke, move('left')).smoke).toBe('none');
  });

  test('blowing smoke after a failed pour goes back to planning with the holes kept', () => {
    const bench = play(towers, smoke, tap('0,1,0'), ...pour, smoke);
    expect(isSmokeShowing(bench)).toBe(true);
    expect(bench).toMatchObject({ phase: 'planning', holes: { pour: '0,1,0' } });
  });

  test('the status line counts dead ends against holes left as holes change', () => {
    const say = (start: Relic, ...actions: Action[]) => statusText(play(start, smoke, ...actions));
    expect(say(towers)).toBe('2 dead ends still closed, 2 holes left. Each dead end needs its own hole.');
    expect(say(towers, tap('0,1,0'))).toBe('1 dead end still closed, 1 hole left. Each dead end needs its own hole.');
    expect(say(towers, tap('1,0,0'), tap('0,1,0'))).toBe(
      '1 dead end still closed and no holes left. Move a hole, or tip the mold.',
    );
    expect(say(towers, tap('0,1,0'), tap('2,1,0'))).toContain('Every dead end is open');
    expect(say({ ...towers, vents: 0 })).toContain('2 dead ends, but you can only drill 1 hole.');
    expect(say({ ...towers, vents: 2 })).toContain('The spare hole can go anywhere.');
  });

  test('it says to pick a pour hole when only the vents are left', () => {
    const flat = relic({ mold: moldFrom([['###']]) });
    const bench = play(flat, smoke, tap('0,0,0'), tap('1,0,0'), tap('0,0,0'));
    expect(statusText(bench)).toBe('Every dead end is open, so no air gets trapped. Now pick where to pour.');
  });

  test('it says when a dead end cannot be drilled from this side', () => {
    const engraved = relic({ mold: moldFrom([['###']], ['top']) });
    expect(statusText(play(engraved, smoke))).toContain('A dead end sits under stone you can’t drill.');
    // The short left tower ends below the overhang, so a drill stops before it gets there.
    const covered = relic({ mold: moldFrom([['###'], ['..#'], ['#.#'], ['###']]) });
    expect(statusText(play(covered, smoke))).toContain('A dead end sits under stone');
  });

  test('it warns about blocks too far for iron, with or without smoke', () => {
    const long = relic({ metal: 'iron', mold: moldFrom([['###########']]) });
    expect(statusText(play(long, smoke, tap('0,0,0')))).toContain('the frosted blocks are too far for the iron');
    expect(statusText(play(long, tap('0,0,0')))).toContain('The frosted blocks are too far for the iron.');
    expect(statusText(play(long, tap('0,0,0'), tap('1,0,0')))).toContain('The frosted blocks are too far');
    const longTowers = relic({ metal: 'iron', mold: moldFrom([['#.........#'], ['###########']]) });
    expect(statusText(play(longTowers, smoke, tap('0,1,0')))).toBe(
      '1 dead end still closed, 1 hole left. Each dead end needs its own hole. The frosted blocks are too far for the iron.',
    );
    expect(statusText(play(long, tap('5,0,0')))).not.toContain('frosted');
  });
});
