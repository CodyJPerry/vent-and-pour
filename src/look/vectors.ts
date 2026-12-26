export type Vec3 = [x: number, y: number, z: number];

/** A repeatable random number from 0 to 1 for each point. */
export function random(x: number, y = 0, z = 0): number {
  const wave = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return wave - Math.floor(wave);
}

const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Smooth 3D noise from 0 to 1. */
export function noise(x: number, y: number, z: number): number {
  const [left, bottom, back] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [smooth(x - left), smooth(y - bottom), smooth(z - back)];
  const alongX = (dy: number, dz: number) =>
    mix(random(left, bottom + dy, back + dz), random(left + 1, bottom + dy, back + dz), u);
  return mix(mix(alongX(0, 0), alongX(1, 0), v), mix(alongX(0, 1), alongX(1, 1), v), w);
}
