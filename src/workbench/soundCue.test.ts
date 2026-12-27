// @vitest-environment node
import { expect, test } from 'vitest';
import { type Relic, moldFrom } from '../relics';
import { drillTargets } from '../rules/drilling';
import { type Action, type Workbench, openWorkbench, workbenchReducer } from './benchState';
import { soundCue } from './soundCue';

const relic: Relic = {
  id: 'test',
  name: 'The Test',
  tier: 'Easy',
  commission: 'Make it well.',
  customer: 'A tester',
  metal: 'bronze',
  vents: 0,
  mold: moldFrom([['#.#', '...'], ['###', '#..']]),
};
/** Plays the actions and lists the sound after each one. */
function hear(start: Workbench, ...actions: Action[]) {
  let bench = start;
  return actions.map((action) => {
    const before = bench;
    bench = workbenchReducer(bench, action);
    return soundCue(before, bench);
  });
}
const opened = openWorkbench(relic);
const [spot, otherSpot] = drillTargets(relic.mold);

test('drilling, a refused drill and filling the hole in each sound different', () => {
  const tap = (block: string): Action => ({ type: 'tap', block });
  expect(hear(opened, tap(spot), tap(otherSpot), tap(otherSpot), tap(spot))).toEqual([
    'drill',
    'refuse',
    'refuse',
    'choose',
  ]);
});

test('moving the chosen spot, tipping and smoke', () => {
  expect(
    hear(
      opened,
      { type: 'moveCursor', columns: 1, rows: 0 },
      { type: 'move', move: 'left' },
      { type: 'move', move: 'left' },
      { type: 'toggleSmoke' },
      { type: 'toggleSmoke' },
    ),
  ).toEqual(['choose', 'tip', 'tip', 'smoke', null]);
});

test('sliding the cut is silent, even just after a refused drill', () => {
  expect(hear(opened, { type: 'tap', block: spot }, { type: 'tap', block: otherSpot }, { type: 'cut', row: 0 })).toEqual([
    'drill',
    'refuse',
    null,
  ]);
});

test.each([
  ['cast', [['##']]],
  ['fail', [['#.#'], ['###']]],
])('a pour, then its result: %s', (result, layers) => {
  const mold = moldFrom(layers);
  const [block] = drillTargets(mold);
  expect(
    hear(
      openWorkbench({ ...relic, mold }),
      { type: 'tap', block },
      { type: 'pour' },
      { type: 'finishPour' },
      { type: 'startAgain' },
    ),
  ).toEqual(['drill', 'pour', result, null]);
});
