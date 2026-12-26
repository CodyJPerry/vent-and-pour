import { type BlockId, type FaceId, type Mold, type Position, blockId, faceId, neighbor } from './rules/blocks';
import type { Metal } from './rules/pour';

export type Tier = 'Easy' | 'Medium' | 'Hard';

export interface Relic {
  readonly id: string;
  readonly name: string;
  readonly tier: Tier;
  readonly metal: Metal;
  readonly vents: number;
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
    mold: moldFrom([...repeat(3, ['#...#']), ['##.##'], ['#####']]),
  },
  {
    id: 'crown',
    name: 'The Crown',
    tier: 'Easy',
    metal: 'bronze',
    vents: 1,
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
    mold: moldFrom([...repeat(6, ['.....', '..#..', '.....']), ...repeat(2, ['#####', '#####', '#####'])]),
  },
  {
    id: 'candle',
    name: 'The Candlestand',
    tier: 'Medium',
    metal: 'bronze',
    vents: 1,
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

/** The relics after this one are built in DEV-195. */
const LAST_FOR_NOW = 'candle';

/** The relic to offer after this one, or null when there are no more for now. */
export function nextRelic({ id }: Relic): Relic | null {
  const next = RELICS.findIndex((relic) => relic.id === id) + 1;
  const last = RELICS.findIndex((relic) => relic.id === LAST_FOR_NOW);
  return next > 0 && next <= last ? RELICS[next] : null;
}
