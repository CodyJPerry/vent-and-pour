// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { moldFrom } from '../relics';
import { blockId, faceId } from './blocks';
import { checkDrill, drillTarget, drillTargets } from './drilling';
import { type Move, NO_HOLES, moveMold } from './moving';
import { pourMetal } from './pour';

// Small made-up shapes, so nothing here gives away a relic's solution.
const U_SHAPE = moldFrom([['#.#'], ['###']]);
const rowOf = (length: number) => moldFrom([['#'.repeat(length)]]).hollow;

describe('drilling', () => {
  const overhang = moldFrom([['#..'], ['...'], ['##.']]);

  test('stops at the highest hollow block, even with stone in between', () => {
    expect(drillTarget(overhang, '0,0,0')).toBe('0,2,0');
    expect(drillTarget(overhang, '1,0,0')).toBe('1,0,0');
  });

  test('offers one block per column', () => {
    expect(drillTargets(overhang).sort()).toEqual(['0,2,0', '1,0,0']);
  });

  test('rejects a block that is not hollow', () => {
    expect(() => drillTarget(overhang, '2,0,0')).toThrow('no hollow block at 2,0,0');
  });
});

describe('engraving', () => {
  test('a plain top can be drilled', () => {
    expect(checkDrill(moldFrom([['#']]), '0,0,0')).toBe('open');
  });

  test('an engraved top cannot', () => {
    expect(checkDrill(moldFrom([['#']], ['top']), '0,0,0')).toBe('engraved');
  });

  test('engraving on another side does not block the drill until it is tipped up', () => {
    const engravedLeft = moldFrom([['##']], ['left']);
    expect(checkDrill(engravedLeft, '0,0,0')).toBe('open');
    const { mold } = moveMold(engravedLeft, NO_HOLES, 'right');
    expect(drillTargets(mold).map((id) => checkDrill(mold, id))).toEqual(['engraved']);
  });
});

describe('trapped air', () => {
  test('a hole at every dead end lets all the air out', () => {
    const result = pourMetal(U_SHAPE.hollow, { pour: '0,1,0', vents: ['2,1,0'] }, 'bronze');
    expect(result).toMatchObject({ ok: true, trappedAir: [], setShort: [] });
    expect(result.filled).toHaveLength(5);
  });

  test('a dead end without a hole traps exactly its own blocks', () => {
    const result = pourMetal(U_SHAPE.hollow, { pour: '0,1,0', vents: [] }, 'bronze');
    expect(result).toMatchObject({ ok: false, trappedAir: ['2,1,0'], setShort: [] });
  });

  test('air never escapes downward', () => {
    const step = moldFrom([['#.'], ['##']]);
    expect(pourMetal(step.hollow, { pour: '1,0,0', vents: [] }, 'bronze').trappedAir).toEqual(['0,1,0']);
  });

  test('blocks that touch only at an edge do not connect', () => {
    const diagonal = moldFrom([['#.'], ['.#']]);
    expect(pourMetal(diagonal.hollow, { pour: '0,1,0', vents: [] }, 'bronze').trappedAir).toEqual(['1,0,0']);
  });
});

describe('cooling', () => {
  test('iron reaches the ninth block, counting its own', () => {
    expect(pourMetal(rowOf(9), { pour: '0,0,0', vents: [] }, 'iron').ok).toBe(true);
  });

  test('iron sets before the tenth', () => {
    const result = pourMetal(rowOf(10), { pour: '0,0,0', vents: [] }, 'iron');
    expect(result).toMatchObject({ ok: false, trappedAir: [], setShort: ['9,0,0'] });
  });

  test('a vent does not add metal', () => {
    const result = pourMetal(rowOf(10), { pour: '0,0,0', vents: ['9,0,0'] }, 'iron');
    expect(result.setShort).toEqual(['9,0,0']);
  });

  test('bronze has no limit', () => {
    expect(pourMetal(rowOf(30), { pour: '0,0,0', vents: [] }, 'bronze').ok).toBe(true);
  });

  test('distance takes the shortest way round', () => {
    const ring = moldFrom([['###', '#.#', '###']]);
    const { distance } = pourMetal(ring.hollow, { pour: '0,0,0', vents: [] }, 'iron');
    expect(distance.get('2,0,2')).toBe(5);
    expect(distance.get('0,0,1')).toBe(2);
  });

  test('a block with both problems counts as trapped air', () => {
    const farChimney = moldFrom([['.........#'], ['##########']]);
    const result = pourMetal(farChimney.hollow, { pour: '0,0,0', vents: [] }, 'iron');
    expect(result.trappedAir).toEqual(['9,1,0']);
    expect(result.setShort).toEqual(['9,0,0']);
  });
});

describe('tipping and turning', () => {
  // No two sides look the same, so a wrong rotation cannot pass by luck.
  const lopsided = moldFrom([['#..', '...'], ['###', '#..']], ['front', 'left']);
  const holes = { pour: '0,1,0', vents: ['2,0,0'] };
  const describeMold = (mold: typeof lopsided) => ({
    blocks: [...mold.hollow.keys()].sort(),
    engraved: [...mold.engraved].sort(),
  });

  test.each(['left', 'right', 'toward', 'away'] as const)('tipping %s clears the holes', (tip) => {
    expect(moveMold(lopsided, holes, tip).holes).toEqual(NO_HOLES);
  });

  test.each(['turnLeft', 'turnRight'] as const)('%s keeps each hole on its own block', (turn) => {
    const after = moveMold(lopsided, holes, turn);
    // The pour hole is on the only tall block, and the vent is at the end of the long arm.
    expect(after.mold.hollow.get(after.holes.pour!)?.[1]).toBe(1);
    const steps = pourMetal(after.mold.hollow, { pour: after.holes.pour!, vents: [] }, 'bronze').distance;
    expect(after.holes.vents.map((id) => steps.get(id))).toEqual([4]);
  });

  test.each<[Move, string]>([
    ['left', '1,0,0'],
    ['right', '-1,0,0'],
    ['toward', '0,0,-1'],
    ['away', '0,0,1'],
  ])('tipping %s brings the matching side up', (tip, sideThatComesUp) => {
    const [x, y, z] = sideThatComesUp.split(',').map(Number);
    const single = { hollow: moldFrom([['#']]).hollow, engraved: new Set([faceId([0, 0, 0], [x, y, z])]) };
    expect(checkDrill(moveMold(single, NO_HOLES, tip).mold, '0,0,0')).toBe('engraved');
  });

  test.each<[Move, Move]>([
    ['left', 'right'],
    ['toward', 'away'],
    ['turnLeft', 'turnRight'],
  ])('%s then %s puts everything back', (first, second) => {
    const there = moveMold(lopsided, NO_HOLES, first);
    const back = moveMold(there.mold, NO_HOLES, second);
    expect(describeMold(there.mold)).not.toEqual(describeMold(lopsided));
    expect(describeMold(back.mold)).toEqual(describeMold(lopsided));
  });

  test('turning a mold with no holes gives it none', () => {
    expect(moveMold(lopsided, NO_HOLES, 'turnLeft').holes).toEqual(NO_HOLES);
  });

  test('ids stay in step with positions', () => {
    const { mold } = moveMold(lopsided, NO_HOLES, 'toward');
    for (const [id, position] of mold.hollow) expect(blockId(position)).toBe(id);
  });
});
