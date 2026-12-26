// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { type Relic, moldFrom } from '../relics';
import { type Action, openWorkbench, rowsDeep, statusText, workbenchReducer } from './benchState';

const relic = (changes: Partial<Relic> = {}): Relic => ({
  id: 'test',
  name: 'The Test',
  tier: 'Easy',
  metal: 'bronze',
  vents: 1,
  mold: moldFrom([['###']]),
  ...changes,
});
const play = (start: Relic, ...actions: Action[]) => actions.reduce(workbenchReducer, openWorkbench(start));
const tap = (block: string): Action => ({ type: 'tap', block });
const move = (step: 'left' | 'away' | 'turnLeft'): Action => ({ type: 'move', move: step });
const cut = (row: number): Action => ({ type: 'cut', row });
const pour: Action = { type: 'pour' };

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
    expect(play(towers, pour).phase).toBe('planning');
  });

  test('a good pour casts the relic and stops more changes', () => {
    const cast = play(towers, tap('0,1,0'), tap('2,1,0'), pour);
    expect(cast.phase).toBe('cast');
    expect(statusText(cast)).toBe('The pour worked. The Test is cast.');
    expect(play(towers, tap('0,1,0'), tap('2,1,0'), pour, move('left'), tap('0,1,0'))).toEqual(cast);
  });

  test('a cast relic can be started again', () => {
    expect(play(towers, tap('0,1,0'), tap('2,1,0'), pour, { type: 'startAgain' })).toEqual(openWorkbench(towers));
  });

  test('trapped air fails the pour, counts the blocks and keeps the holes', () => {
    const failed = play(towers, tap('0,1,0'), pour);
    expect(failed).toMatchObject({ phase: 'failed', holes: { pour: '0,1,0', vents: [] } });
    expect(statusText(failed)).toBe(
      'The pour failed. Trapped air kept the metal out of 1 block. It needs a way up and out.',
    );
    expect(play(towers, tap('0,1,0'), pour, tap('2,1,0'), pour).phase).toBe('cast');
  });

  test('iron that sets early fails the pour and counts the blocks', () => {
    const long = relic({ metal: 'iron', mold: moldFrom([['###########']]) });
    expect(statusText(play(long, tap('0,0,0'), pour))).toBe(
      'The pour failed. The iron set 2 blocks short. Pour closer to the far end.',
    );
  });
});
