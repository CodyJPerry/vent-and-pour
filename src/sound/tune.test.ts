// @vitest-environment node
import { expect, test } from 'vitest';
import { ANVIL, DRONE, MELODY, ROUND_SECONDS } from './tune';

test.each([
  ['melody', MELODY],
  ['drone', DRONE],
])('the %s fills the round exactly, so the loop has no gap or overlap', (_name, notes) => {
  const last = notes.at(-1)!;
  expect(last.at + last.length).toBe(ROUND_SECONDS);
});

test('the tune ends on the note it started from', () => {
  expect(MELODY.at(-1)!.pitch).toBe(MELODY[0].pitch);
});

test('every anvil strike falls on a beat inside the round', () => {
  for (const { at } of ANVIL) {
    expect(Number.isInteger(at)).toBe(true);
    expect(at).toBeLessThan(ROUND_SECONDS);
  }
});
