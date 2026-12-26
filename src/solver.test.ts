// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { RELICS, moldFrom } from './relics';
import { ALL_DIRECTIONS, spread } from './rules/blocks';
import { pourMetal } from './rules/pour';
import { allDrillings, solve } from './solver';

/**
 * From the Relics table in docs/BRIEF.md. If a count changes, a rule or a shape changed.
 * Tests compare counts only, so a failure never prints a solution.
 */
const EXPECTED = [
  { id: 'horseshoe', tier: 'Easy', metal: 'bronze', vents: 0, sides: 5, winning: 45, tried: 50 },
  { id: 'crown', tier: 'Easy', metal: 'bronze', vents: 1, sides: 4, winning: 784, tried: 1040 },
  { id: 'hammer', tier: 'Easy', metal: 'iron', vents: 1, sides: 6, winning: 365, tried: 1250 },
  { id: 'candle', tier: 'Medium', metal: 'bronze', vents: 1, sides: 2, winning: 36, tried: 297 },
  { id: 'key', tier: 'Medium', metal: 'iron', vents: 1, sides: 2, winning: 20, tried: 194 },
  { id: 'sword', tier: 'Hard', metal: 'iron', vents: 1, sides: 1, winning: 6, tried: 298 },
  { id: 'helm', tier: 'Hard', metal: 'iron', vents: 2, sides: 1, winning: 16, tried: 29210 },
  { id: 'dragon', tier: 'Hard', metal: 'iron', vents: 2, sides: 1, winning: 3, tried: 13880 },
];
const SLOW_MACHINE_MS = 60_000;

test('the relics are in play order', () => {
  expect(RELICS.map((relic) => relic.id)).toEqual(EXPECTED.map((row) => row.id));
});

describe.each(EXPECTED)('$id', ({ id, ...expected }) => {
  const relic = RELICS.find((candidate) => candidate.id === id)!;

  test('matches the counts in the brief', { timeout: SLOW_MACHINE_MS }, () => {
    const sides = solve(relic);
    const total = (count: (side: (typeof sides)[number]) => number) =>
      sides.reduce((sum, side) => sum + count(side), 0);
    expect({
      tier: relic.tier,
      metal: relic.metal,
      vents: relic.vents,
      sides: total((side) => (side.winning.length > 0 ? 1 : 0)),
      winning: total((side) => side.winning.length),
      tried: total((side) => side.tried),
    }).toEqual(expected);
  });

  test('is one connected piece', () => {
    const { hollow } = relic.mold;
    const [firstBlock] = hollow.keys();
    expect(spread(hollow, [firstBlock], ALL_DIRECTIONS).size).toBe(hollow.size);
  });
});

test('the Hammer teaches the cooling limit without being tipped', () => {
  const hammer = RELICS.find(({ id }) => id === 'hammer')!;
  const { hollow } = hammer.mold;
  const pours = allDrillings(hammer.mold, hammer.vents).map((holes) => pourMetal(hollow, holes, 'iron'));
  const count = (matches: (pour: (typeof pours)[number]) => boolean) => pours.filter(matches).length;
  expect(count(({ ok }) => ok)).toBeGreaterThan(0);
  expect(count(({ setShort }) => setShort.length > 0)).toBeGreaterThan(0);
});

test('drillings use no more vents than allowed, and never repeat a hole', () => {
  const drillings = allDrillings(moldFrom([['###']]), 2);
  // Each of 3 pour holes goes with no vent, either other hole, or both.
  expect(drillings).toHaveLength(12);
  for (const { pour, vents } of drillings) expect(new Set([pour, ...vents]).size).toBe(1 + vents.length);
});

test('drillings skip engraved blocks', () => {
  expect(allDrillings(moldFrom([['###']], ['top']), 2)).toEqual([]);
});
