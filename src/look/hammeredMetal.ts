import * as THREE from 'three';
import { random } from './vectors';

const SIZE = 512;
const DENTS = 420;

let dents: THREE.Texture | undefined;

/** Hammer marks: overlapping shallow dishes, drawn once as a height map that repeats without a seam. */
export function hammeredMetal(): THREE.Texture {
  if (dents) return dents;
  const heights = new Float32Array(SIZE * SIZE).fill(1);
  const wrap = (n: number) => Math.floor((n + SIZE) % SIZE);

  for (let i = 0; i < DENTS; i++) {
    const [centerX, centerY] = [random(i, 1) * SIZE, random(i, 2) * SIZE];
    const radius = 16 + random(i, 3) * 26;
    const floor = 0.35 + random(i, 4) * 0.4;
    for (let y = -Math.ceil(radius); y <= radius; y++) {
      for (let x = -Math.ceil(radius); x <= radius; x++) {
        const outward = (x * x + y * y) / (radius * radius);
        if (outward > 1) continue;
        const at = wrap(centerY + y) * SIZE + wrap(centerX + x);
        heights[at] = Math.min(heights[at], floor + outward * (1 - floor));
      }
    }
  }

  const pixels = new Uint8Array(SIZE * SIZE * 4);
  heights.forEach((height, i) => pixels.fill(height * 235 + random(i) * 14, i * 4, i * 4 + 4));
  dents = new THREE.DataTexture(pixels, SIZE, SIZE);
  dents.wrapS = dents.wrapT = THREE.RepeatWrapping;
  dents.minFilter = THREE.LinearMipmapLinearFilter;
  dents.magFilter = THREE.LinearFilter;
  dents.generateMipmaps = true;
  dents.anisotropy = 8;
  dents.needsUpdate = true;
  return dents;
}
