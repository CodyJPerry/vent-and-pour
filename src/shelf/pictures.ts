const FILES = import.meta.glob<string>('./pictures/*.webp', { eager: true, import: 'default' });

type Look = 'wood' | 'metal';

/** Width and height in blocks, so every relic keeps its true size beside the others. */
const SIZES: Record<string, Record<Look, [width: number, height: number]>> = {
  horseshoe: { wood: [4.64, 5.82], metal: [4.64, 5.77] },
  crown: { wood: [6.82, 6.0], metal: [6.82, 6.0] },
  hammer: { wood: [5.73, 8.52], metal: [5.73, 8.52] },
  candle: { wood: [6.32, 7.05], metal: [6.32, 7.0] },
  key: { wood: [3.82, 9.36], metal: [3.77, 9.36] },
  sword: { wood: [6.32, 9.95], metal: [6.32, 9.91] },
  helm: { wood: [6.27, 6.48], metal: [6.27, 6.48] },
  dragon: { wood: [8.0, 7.23], metal: [8.0, 7.2] },
};

/** Pictures were drawn from the 3D models. Redraw them if a relic's shape or material changes. */
export function pictureOf(relicId: string, look: Look) {
  const [width, height] = SIZES[relicId][look];
  return { file: FILES[`./pictures/${relicId}-${look}.webp`], width, height };
}
