import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const roundedBox = (width: number, height: number, depth: number, radius: number) =>
  new RoundedBoxGeometry(width, height, depth, 3, radius);

/** Lays a texture flat on each side of a shape, repeating every `size` units, so bricks and planks aren't stretched. */
export function layTexture<Shape extends THREE.BufferGeometry>(shape: Shape, size: number): Shape {
  const { position, normal } = shape.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [facingX, facingY, facingZ] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs);
    const [across, up] = facingZ >= facingX && facingZ >= facingY ? [x, y] : facingX > facingY ? [z, y] : [x, z];
    uv.set([across / size, up / size], i * 2);
  }
  shape.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return shape;
}

/** Plain forged iron. */
export const IRON = { color: '#4b4a4d', metalness: 0.9, roughness: 0.42 };
