// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { RELICS, moldFrom } from '../relics';
import { SIDES, allDrillings } from '../solver';
import { ringBlocks } from '../workbench/smokeRings';
import { blockId, positionOf } from './blocks';
import { drillTarget } from './drilling';
import { NO_HOLES, moveMold } from './moving';
import { pourMetal } from './pour';
import { closedDeadEnds, deadEnds, smokePath } from './smoke';

const SLOW_MACHINE_MS = 60_000;

describe('dead ends', () => {
  test('two towers make two, and a hole in one closes only that one', () => {
    const { hollow } = moldFrom([['#.#'], ['###']]);
    expect(deadEnds(hollow)).toEqual([['0,1,0'], ['2,1,0']]);
    expect(closedDeadEnds(hollow, { pour: '0,1,0', vents: [] })).toEqual([['2,1,0']]);
    expect(closedDeadEnds(hollow, { pour: null, vents: ['0,1,0', '2,1,0'] })).toEqual([]);
  });

  test('a flat top is one dead end, however wide', () => {
    expect(deadEnds(moldFrom([['###', '#.#']]).hollow)).toHaveLength(1);
  });

  test('a level with any way up is not a dead end', () => {
    expect(deadEnds(moldFrom([['#..'], ['###']]).hollow)).toEqual([['0,1,0']]);
  });
});

describe('the way smoke climbs', () => {
  const { hollow } = moldFrom([['..#'], ['###'], ['#..']]);

  test('goes up, sideways to the nearest way up, then up again', () => {
    expect(smokePath(hollow, '0,0,0')).toEqual(['0,0,0', '0,1,0', '1,1,0', '2,1,0', '2,2,0']);
  });

  test('stays put in a dead end', () => {
    expect(smokePath(hollow, '2,2,0')).toEqual(['2,2,0']);
  });
});

describe.each(RELICS)('$id, from all six sides', (relic) => {
  const molds = SIDES.map((moves) =>
    moves.reduce((mold, move) => moveMold(mold, NO_HOLES, move).mold, relic.mold),
  );

  // Counts only, so a failure never prints a drilling that works.
  test('smoke agrees with the pour for every drilling', { timeout: SLOW_MACHINE_MS }, () => {
    let disagreements = 0;
    for (const mold of molds) {
      const ends = deadEnds(mold.hollow);
      for (const holes of allDrillings(mold, relic.vents)) {
        const { trappedAir } = pourMetal(mold.hollow, holes, 'bronze');
        const trapped = new Set(trappedAir);
        const opened = new Set([holes.pour, ...holes.vents]);
        // Every closed dead end must trap air, and no other dead end may.
        const agrees = ends.every((end) => {
          const isClosed = !end.some((id) => opened.has(id));
          return end.every((id) => trapped.has(id) === isClosed);
        });
        const anyClosed = ends.some((end) => !end.some((id) => opened.has(id)));
        if (!agrees || anyClosed !== trapped.size > 0) disagreements += 1;
      }
    }
    expect(disagreements).toBe(0);
  });

  test('smoke from every block ends in a dead end, one neighbor at a time', () => {
    for (const { hollow } of molds) {
      const inDeadEnd = new Set(deadEnds(hollow).flat());
      for (const start of hollow.keys()) {
        const path = smokePath(hollow, start);
        expect(inDeadEnd.has(path[path.length - 1])).toBe(true);
        path.slice(1).forEach((id, i) => {
          const [from, to] = [positionOf(hollow, path[i]), positionOf(hollow, id)];
          expect(Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1]) + Math.abs(to[2] - from[2])).toBe(1);
          expect(to[1]).toBeGreaterThanOrEqual(from[1]);
        });
      }
    }
  });

  test('every dead end gets one ring of its own on top of the stone', () => {
    for (const mold of molds) {
      const ends = deadEnds(mold.hollow);
      const rings = ringBlocks(mold, ends);
      rings.forEach((id, i) => expect(ends[i]).toContain(id));
      const columns = rings.map((id) => blockId(positionOf(mold.hollow, drillTarget(mold, id))));
      expect(new Set(columns).size).toBe(ends.length);
    }
  });
});
