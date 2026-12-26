import type { BufferGeometry } from 'three';
import { softBlocks } from '../look/softBlocks';
import { type Vec3, noise, random } from '../look/vectors';
import { type Mold, blockId } from '../rules/blocks';
import { moldSize } from './benchState';

/**
 * rough: the outside. sawn: the cut face. hollow: the clay inside.
 * stain: where the hollow carries on into the stone that was cut away.
 */
export type StonePart = 'rough' | 'sawn' | 'hollow' | 'stain';

const DEEPEST_DENT = 0.6;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

type StoneParts = ReadonlyMap<StonePart, BufferGeometry>;
/** Finished shapes, kept as long as their mold is, so sliding the cut back and forth is instant. */
const finished = new WeakMap<Mold, Map<number, StoneParts>>();

export function shapeStone(mold: Mold, cut: number): StoneParts {
  let shapes = finished.get(mold);
  if (!shapes) finished.set(mold, (shapes = new Map()));
  let parts = shapes.get(cut);
  if (!parts) shapes.set(cut, (parts = buildStone(mold, cut)));
  return parts;
}

/** The stone around the hollow: one block thick on every side, with the rows in front of the cut removed. */
function buildStone(mold: Mold, cut: number): StoneParts {
  const [columns, height, rows] = moldSize(mold);
  const isHollow = (x: number, y: number, z: number) => mold.hollow.has(blockId([x, y, z]));

  const stone: Vec3[] = [];
  for (let x = -1; x <= columns; x++) {
    for (let y = -1; y <= height; y++) {
      for (let z = -1; z <= cut; z++) if (!isHollow(x, y, z)) stone.push([x, y, z]);
    }
  }

  const facesHollow = ([x, y, z]: Vec3, [dx, dy, dz]: Vec3) => isHollow(x + dx, y + dy, z + dz);
  const partOf = (block: Vec3, direction: Vec3): StonePart => {
    const onCutFace = direction[2] === 1 && block[2] === cut && cut < rows;
    if (facesHollow(block, direction)) return onCutFace ? 'stain' : 'hollow';
    return onCutFace ? 'sawn' : 'rough';
  };

  /**
   * Rough quarry stone outside, chipped along its edges. The top stays nearly level for the drill tiles, and the
   * cut leaves a clean, straight edge.
   * Points move less the deeper they are, down to nothing at the hollow, so edges don't push past their neighbors.
   */
  const roughen = (point: Vec3): Vec3 => {
    const size = [columns, height, rows];
    // From 0 at the hollow to 1 on the outside of the stone.
    const outwards = point.map((n, axis) => clamp01(Math.max(-0.5 - n, n - size[axis] + 0.5)));
    if (outwards.every((n) => n === 0)) return point;
    const [x, y, z] = point;
    const awayFromCut = cut < rows ? clamp01(cut + 0.5 - z) : 1;
    const broad = noise(x * 0.55 + 3, y * 0.55, z * 0.55);
    const fine = noise(x * 1.9, y * 1.9 + 5, z * 1.9);

    return point.map((n, axis) => {
      const isHighSide = n > size[axis] / 2;
      const isTop = axis === 1 && isHighSide;
      const nearEdge = Math.max(outwards[(axis + 1) % 3], outwards[(axis + 2) % 3]) ** 2;
      const face = isTop ? fine * 0.06 : Math.max(0, broad - 0.3) * 0.6 + fine * 0.1;
      const chip = (0.05 + Math.max(0, broad - 0.4) * 0.5) * nearEdge * (isTop ? 0.3 : 1);
      const inwards = Math.min(DEEPEST_DENT, face + chip) * outwards[axis] * awayFromCut;
      return isHighSide ? n - inwards : n + inwards;
    }) as Vec3;
  };

  return softBlocks<StonePart>(stone, {
    radius: 0.11,
    cornerShade: 1.15,
    seam: 0.12,
    textureSize: 5,
    group: partOf,
    tint: (block, direction) => (facesHollow(block, direction) ? 0.9 + random(...block) * 0.14 : 1),
    warp: roughen,
  });
}
