// @vitest-environment node
import { expect, test } from 'vitest';
import { moldFrom } from '../relics';
import { pourMetal } from '../rules/pour';
import { fillStart, pourSeconds } from './fillTiming';

const mold = moldFrom([['#.#'], ['###']]);
const result = pourMetal(mold.hollow, { pour: '0,1,0', vents: ['2,1,0'] }, 'bronze');

test('metal fills from the bottom, and nearer blocks first within a layer', () => {
  const order = [...result.filled].sort((a, b) => fillStart(mold, result, a) - fillStart(mold, result, b));
  expect(order).toEqual(['0,0,0', '1,0,0', '2,0,0', '0,1,0', '2,1,0']);
});

test('the result waits for the last block to fill, but not with reduced motion', () => {
  // The last block is one layer up and five blocks from the pour hole.
  expect(pourSeconds(mold, result, false)).toBeCloseTo(0.5 + 0.3 + 5 * 0.035 + 0.3 + 0.9);
  expect(pourSeconds(mold, result, true)).toBe(0.15);
});
