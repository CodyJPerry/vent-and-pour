import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { NOISE } from '../look/moltenMetal';
import { forgeTime } from './forgeTime';

const SHEETS = [0, 1, 2];
const WIDTH = 5;
const HEIGHT = 4.4;

const VERTEX = /* glsl */ `
  varying vec2 vPlace;
  void main() {
    vPlace = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const FRAGMENT = /* glsl */ `
  varying vec2 vPlace;
  uniform float uTime, uSeed;
  ${NOISE}
  void main() {
    float x = (vPlace.x - 0.5) * 2.0, y = vPlace.y;
    float ragged = layeredNoise(vec3(x * 2.6 + uSeed, y * 2.2 - uTime * 1.5, uTime * 0.35 + uSeed));
    float lick = layeredNoise(vec3(x * 5.0 + uSeed * 2.0, y * 1.4 - uTime * 2.1, uSeed));
    float height = (1.0 - x * x) * (0.5 + 0.75 * lick);
    float heat = smoothstep(0.0, 0.42, height - y + (ragged - 0.5) * 0.75) * smoothstep(0.0, 0.08, y);
    vec3 color = mix(vec3(0.75, 0.06, 0.0), vec3(1.7, 0.55, 0.06), heat);
    color = mix(color, vec3(2.2, 1.25, 0.4), smoothstep(0.75, 1.0, heat) * (1.0 - y));
    gl_FragColor = vec4(color * heat * 0.5, 1.0);
  }
`;

/** Three sheets of fire, one behind the other, moved on the graphics card. */
export function Flames() {
  const materials = useMemo(
    () =>
      SHEETS.map(
        (sheet) =>
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { uTime: forgeTime, uSeed: { value: sheet * 9.1 } },
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
          }),
      ),
    [],
  );
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);
  return materials.map((material, i) => (
    <mesh
      key={i}
      material={material}
      position={[(i - 1) * 0.7, HEIGHT / 2, (i - 1) * 0.35]}
      scale={[1 - i * 0.12, 1 - i * 0.13, 1]}
    >
      <planeGeometry args={[WIDTH, HEIGHT]} />
    </mesh>
  ));
}
