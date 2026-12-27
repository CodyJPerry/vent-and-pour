import { type BlockId, type FaceId, type Mold, type Position, blockId, faceId, neighbor } from './rules/blocks';
import type { Metal } from './rules/pour';

export const TIERS = ['Easy', 'Medium', 'Hard'] as const;
export type Tier = (typeof TIERS)[number];

export interface Relic {
  readonly id: string;
  readonly name: string;
  readonly tier: Tier;
  readonly metal: Metal;
  readonly vents: number;
  /** What the customer asked for, in their words. */
  readonly commission: string;
  readonly customer: string;
  /** The rule this relic introduces, if it brings a new one. */
  readonly lesson?: string;
  readonly mold: Mold;
}

const SIDE = {
  top: [0, 1, 0],
  bottom: [0, -1, 0],
  front: [0, 0, 1],
  back: [0, 0, -1],
  left: [-1, 0, 0],
  right: [1, 0, 0],
} as const satisfies Record<string, Position>;
type Side = keyof typeof SIDE;

/** Rows run back to front, and each character is a column from left to right. */
type Layer = readonly string[];

const HOLLOW = '#';
const repeat = (count: number, layer: Layer): Layer[] => Array.from({ length: count }, () => layer);

/** Builds a mold from layers listed top to bottom. Every outer face on an engraved side is engraved. */
export function moldFrom(layers: readonly Layer[], engravedSides: readonly Side[] = []): Mold {
  const hollow = new Map<BlockId, Position>();
  layers.forEach((rows, depth) =>
    rows.forEach((columns, z) =>
      [...columns].forEach((character, x) => {
        if (character !== HOLLOW) return;
        const position: Position = [x, layers.length - 1 - depth, z];
        hollow.set(blockId(position), position);
      }),
    ),
  );

  const engraved = new Set<FaceId>();
  for (const side of engravedSides) {
    for (const position of hollow.values()) {
      const isOuterFace = !hollow.has(blockId(neighbor(position, SIDE[side])));
      if (isOuterFace) engraved.add(faceId(position, SIDE[side]));
    }
  }
  return { hollow, engraved };
}

/** The eight relics in play order. */
export const RELICS: readonly Relic[] = [
  {
    id: 'horseshoe',
    name: 'The Horseshoe',
    tier: 'Easy',
    metal: 'bronze',
    vents: 0,
    commission: 'He has thrown four this week. Make it heavier than his opinions.',
    customer: 'The carter at Low Gate',
    lesson: 'Air rises and gets stuck at dead ends. Every dead end needs a hole.',
    mold: moldFrom([...repeat(3, ['#...#']), ['##.##'], ['#####']]),
  },
  {
    id: 'crown',
    name: 'The Crown',
    tier: 'Easy',
    metal: 'bronze',
    vents: 1,
    commission: 'The last one was made for the old king. He had a larger head.',
    customer: 'The steward of Hollin Hall',
    lesson: 'Engraved sides can’t be drilled. A vent is a second hole that lets air out.',
    mold: moldFrom(
      [
        ...repeat(2, ['#...#', '.....', '.....', '.....', '#...#']),
        ...repeat(2, ['#####', '#...#', '#...#', '#...#', '#####']),
      ],
      ['bottom'],
    ),
  },
  {
    id: 'hammer',
    name: 'The Hammer',
    tier: 'Easy',
    metal: 'iron',
    vents: 1,
    commission: 'The old one outlived three smiths. I would like this one to outlive four.',
    customer: 'Your own forge master',
    lesson: 'Iron sets after 9 blocks. Frost marks the blocks it won’t reach.',
    mold: moldFrom([...repeat(6, ['.....', '..#..', '.....']), ...repeat(2, ['#####', '#####', '#####'])]),
  },
  {
    id: 'candle',
    name: 'The Candlestand',
    tier: 'Medium',
    metal: 'bronze',
    vents: 1,
    commission: 'Three candles. The hall below has not seen daylight since the hinge broke.',
    customer: 'The keeper of the Long Stair',
    mold: moldFrom(
      [
        ...repeat(2, ['.......', '#..#..#', '.......']),
        ['.......', '#######', '.......'],
        ...repeat(2, ['.......', '...#...', '.......']),
        ['..###..', '..###..', '..###..'],
      ],
      ['front', 'back', 'bottom'],
    ),
  },
  {
    id: 'key',
    name: 'The Gate Key',
    tier: 'Medium',
    metal: 'iron',
    vents: 1,
    commission: 'We have the lock. We have had the lock for ninety years.',
    customer: 'The gatewarden of Karrow Deep',
    mold: moldFrom(
      [['####'], ['#..#'], ['#..#'], ['####'], ['.#..'], ['.#..'], ['.###'], ['.#..'], ['.###']],
      ['front', 'back'],
    ),
  },
  {
    id: 'sword',
    name: 'The Sword',
    tier: 'Hard',
    metal: 'iron',
    vents: 1,
    commission: 'Engrave the flats, not the edge. I intend to use the edge.',
    customer: 'Unsigned, paid in full',
    mold: moldFrom(
      [...repeat(5, ['...#...']), ['#..#..#'], ['#######'], ...repeat(2, ['...#...']), ['..###..']],
      ['front', 'back'],
    ),
  },
  {
    id: 'helm',
    name: 'The Helm',
    tier: 'Hard',
    metal: 'iron',
    vents: 2,
    commission: 'My brother’s had no eye slit. Learn from this.',
    customer: 'A shield-bearer, recently promoted',
    mold: moldFrom(
      [
        ['.....', '.###.', '.###.', '.###.', '.....'],
        ['.###.', '#####', '#####', '#####', '.###.'],
        ...repeat(2, ['.###.', '#...#', '#...#', '#...#', '#.#.#']),
        ['.###.', '#...#', '#...#', '#...#', '##.##'],
      ],
      ['top'],
    ),
  },
  {
    id: 'dragon',
    name: 'The Dragon',
    tier: 'Hard',
    metal: 'iron',
    vents: 2,
    commission: 'Engrave every scale. Leave the chest bare. That is how we got him.',
    customer: 'The council of the Under-Hall',
    mold: moldFrom(
      [
        ['.........', '.........', '.........', '.........', '....#....', '.........', '.........'],
        ['.........', '.........', '.........', '##.....##', '....#....', '....#....', '....#....'],
        ['.........', '.........', '.........', '###...###', '....#....', '.........', '.........'],
        ['.........', '.........', '.........', '.###.###.', '....#....', '.........', '.........'],
        ['....#....', '.........', '....#....', '...###...', '....#....', '.........', '.........'],
        ['....#....', '....#....', '...###...', '...###...', '...###...', '....#....', '.........'],
        ['.........', '.........', '...#.#...', '.........', '...#.#...', '.........', '.........'],
      ],
      ['left', 'right', 'back', 'bottom'],
    ),
  },
];

/** The first relic in play order that hasn't been cast, or null when all of them have. */
export const nextUnmade = (finished: { has(id: string): boolean }): Relic | null =>
  RELICS.find(({ id }) => !finished.has(id)) ?? null;
