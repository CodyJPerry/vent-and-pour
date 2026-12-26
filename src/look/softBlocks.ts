import * as THREE from 'three';
import type { Vec3 } from './vectors';

/**
 * Joins blocks into smooth meshes with rounded outer edges and filled inner corners.
 * Every shift depends only on where a point is, so neighboring faces always meet without cracks.
 */
export interface SoftBlockOptions<Group extends string> {
  /** How far the rounding reaches, in blocks. */
  radius: number;
  /** Darkens block edges, so players can count blocks. */
  seam: number;
  cornerShade: number;
  /** Blocks per texture repeat. */
  textureSize: number;
  /** Faces in the same group share one mesh and one material. */
  group: (block: Vec3, direction: Vec3) => Group;
  tint?: (block: Vec3, direction: Vec3) => number;
  /** Moves points before the edges are rounded, to roughen a surface. */
  warp?: (point: Vec3) => Vec3;
}

const DIRECTIONS: Vec3[] = [
  [0, 1, 0],
  [0, -1, 0],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const DARKEST_SHADE = 0.15;

/** Packs a point into one whole number, which is much faster to look up than text. Good for -2 to 14 blocks. */
const KEY_RANGE = 16_384;
const keyPart = (n: number) => Math.round(n * 1000) + 2000;
const pointKey = (x: number, y: number, z: number) =>
  (keyPart(x) * KEY_RANGE + keyPart(y)) * KEY_RANGE + keyPart(z);
type IsSolid = (x: number, y: number, z: number) => boolean;

const step = (a: Vec3, b: Vec3, distance = 1): Vec3 => [
  a[0] + b[0] * distance,
  a[1] + b[1] * distance,
  a[2] + b[2] * distance,
];

interface SurfacePoint {
  position: Vec3;
  shade: number;
}
interface FaceSet {
  positions: number[];
  colors: number[];
  uvs: number[];
  /** Points with the same key share a normal, which hides the edges between faces. */
  keys: number[];
}

export function softBlocks<Group extends string>(blocks: Iterable<Vec3>, options: SoftBlockOptions<Group>) {
  const { radius, textureSize } = options;
  const solid = [...blocks];
  const isSolid = solidLookup(solid);
  // Points across a face, packed closer near the edges where it curves.
  const spacing = [-0.5, -0.5 + radius * 0.45, -0.5 + radius, 0, 0.5 - radius, 0.5 - radius * 0.45, 0.5];
  const last = spacing.length - 1;

  const surface = new Map<number, SurfacePoint>();
  const surfacePoint = (point: Vec3, key: number): SurfacePoint => {
    const known = surface.get(key);
    if (known) return known;
    const { fullness, normal } = sampleSolid(isSolid, point, radius);
    const inward = radius * 1.8 * (0.5 - fullness);
    const enclosed = sampleSolid(isSolid, step(point, normal, 0.5), 0.5).fullness;
    const made = {
      position: step(options.warp?.(point) ?? point, normal, -inward),
      shade: Math.max(DARKEST_SHADE, 1 - enclosed * options.cornerShade),
    };
    surface.set(key, made);
    return made;
  };

  const sets = new Map<Group, FaceSet>();
  for (const block of solid) {
    for (const direction of DIRECTIONS) {
      if (isSolid(...step(block, direction))) continue;
      const group = options.group(block, direction);
      let set = sets.get(group);
      if (!set) sets.set(group, (set = { positions: [], colors: [], uvs: [], keys: [] }));

      const axis = direction.findIndex((n) => n !== 0);
      const [across, along] = [(axis + 1) % 3, (axis + 2) % 3];
      const tint = options.tint?.(block, direction) ?? 1;
      const grid = spacing.flatMap((b, row) =>
        spacing.map((a, column) => {
          const point = step(block, direction, 0.5);
          point[across] += a;
          point[along] += b;
          const key = pointKey(...point);
          const { position, shade } = surfacePoint(point, key);
          const onSeam = row === 0 || row === last || column === 0 || column === last;
          return {
            key,
            position,
            color: shade * tint * (onSeam ? 1 - options.seam : 1),
            uv: [
              (axis === 0 ? point[2] : point[0]) / textureSize,
              (axis === 1 ? point[2] : point[1]) / textureSize,
            ],
          };
        }),
      );

      for (let row = 0; row < last; row++) {
        for (let column = 0; column < last; column++) {
          const corner = row * spacing.length + column;
          const above = corner + spacing.length;
          const triangles = [corner, corner + 1, above + 1, corner, above + 1, above];
          if (direction[axis] < 0) triangles.reverse();
          for (const index of triangles) {
            const { key, position, color, uv } = grid[index];
            set.positions.push(...position);
            set.colors.push(color, color, color);
            set.uvs.push(...uv);
            set.keys.push(key);
          }
        }
      }
    }
  }
  return new Map([...sets].map(([group, set]) => [group, toGeometry(set)]));
}

/** A yes or no for every spot around the blocks. The mesh asks hundreds of thousands of times, so this must be quick. */
function solidLookup(blocks: readonly Vec3[]): IsSolid {
  const low = [0, 1, 2].map((axis) => Math.min(...blocks.map((block) => block[axis])));
  const size = [0, 1, 2].map((axis) => Math.max(...blocks.map((block) => block[axis])) - low[axis] + 1);
  const [lowX, lowY, lowZ] = low;
  const [sizeX, sizeY, sizeZ] = size;
  const filled = new Uint8Array(sizeX * sizeY * sizeZ);
  for (const [x, y, z] of blocks) filled[((x - lowX) * sizeY + y - lowY) * sizeZ + z - lowZ] = 1;
  return (x, y, z) => {
    const [i, j, k] = [x - lowX, y - lowY, z - lowZ];
    if (i < 0 || j < 0 || k < 0 || i >= sizeX || j >= sizeY || k >= sizeZ) return false;
    return filled[(i * sizeY + j) * sizeZ + k] === 1;
  };
}

/** How much of a small box around a point is solid, and which way the surface there faces. */
function sampleSolid(isSolid: IsSolid, point: Vec3, radius: number) {
  const nearest = (n: number) => Math.round(n);
  let fullness = 0;
  const normal: Vec3 = [0, 0, 0];

  for (let x = nearest(point[0] - radius); x <= nearest(point[0] + radius); x++) {
    for (let y = nearest(point[1] - radius); y <= nearest(point[1] + radius); y++) {
      for (let z = nearest(point[2] - radius); z <= nearest(point[2] + radius); z++) {
        if (!isSolid(x, y, z)) continue;
        const inX = overlap(point[0], x, radius);
        const inY = overlap(point[1], y, radius);
        const inZ = overlap(point[2], z, radius);
        fullness += inX * inY * inZ;
        normal[0] += facing(point[0], x, radius) * inY * inZ;
        normal[1] += facing(point[1], y, radius) * inX * inZ;
        normal[2] += facing(point[2], z, radius) * inX * inY;
      }
    }
  }
  const length = Math.hypot(...normal);
  const unit: Vec3 = length > 0.01 ? [normal[0] / length, normal[1] / length, normal[2] / length] : normal;
  return { fullness, normal: unit };
}

/** The share of the box from `at - radius` to `at + radius` that lies inside a block. */
function overlap(at: number, block: number, radius: number): number {
  const length = Math.min(at + radius, block + 0.5) - Math.max(at - radius, block - 0.5);
  return Math.max(0, length) / (2 * radius);
}

/** 1 when the block fills only the low end of the box, -1 when only the high end, 0 when both or neither. */
function facing(at: number, block: number, radius: number): number {
  const fillsHighEnd = at + radius > block - 0.5 && at + radius <= block + 0.5;
  const fillsLowEnd = at - radius >= block - 0.5 && at - radius < block + 0.5;
  return Number(fillsLowEnd) - Number(fillsHighEnd);
}

function toGeometry({ positions, colors, uvs, keys }: FaceSet): THREE.BufferGeometry {
  const sums = new Map<number, THREE.Vector3>();
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let first = 0; first < keys.length; first += 3) {
    a.fromArray(positions, first * 3);
    b.fromArray(positions, first * 3 + 3).sub(a);
    c.fromArray(positions, first * 3 + 6).sub(a);
    const faceNormal = b.cross(c);
    for (let index = first; index < first + 3; index++) {
      const key = keys[index];
      const sum = sums.get(key);
      if (sum) sum.add(faceNormal);
      else sums.set(key, faceNormal.clone());
    }
  }
  for (const sum of sums.values()) sum.normalize();
  const normals = new Float32Array(positions.length);
  keys.forEach((key, index) => sums.get(key)?.toArray(normals, index * 3));

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geometry;
}
