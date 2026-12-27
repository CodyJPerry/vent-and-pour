import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { type Vec3, random } from '../look/vectors';
import { useGeometry } from '../look/useGeometry';
import { prefersReducedMotion } from '../motion';
import { forgeTime } from './forgeTime';

type Kind = 'ember' | 'dust';

/** Where each point is, and how bright. `position` and `seed` are random numbers from 0 to 1. */
const PATH: Record<Kind, string> = {
  ember: /* glsl */ `
    float life = fract(uTime * (0.1 + seed * 0.16) + seed * 9.0);
    vec3 place = vec3(position.x - 0.5 + sin(uTime * 0.8 + seed * 40.0) * 0.12 * life, life, position.z - 0.5);
    vBright = sin(life * 3.14) * (1.4 + sin(uTime * 9.0 + seed * 50.0) * 0.5);
  `,
  dust: /* glsl */ `
    float drift = fract(uTime * 0.012 * (1.0 + seed) + seed);
    vec3 place = vec3(position.x - 0.5 + sin(uTime * 0.13 + seed * 30.0) * 0.05, fract(position.y + drift) - 0.5, position.z - 0.5);
    vBright = 0.35 + 0.3 * sin(uTime * 0.5 + seed * 30.0);
  `,
};

interface Props {
  kind: Kind;
  count: number;
  /** The space they move in. */
  box: Vec3;
  size: number;
  color: string;
}

/** Embers rise from the fire and dust hangs in the air. Dust stays still, and embers are left out, with reduced motion. */
export function Motes({ kind, count, box, size, color }: Props) {
  const height = useThree((state) => state.size.height * state.viewport.dpr);
  const geometry = useGeometry(() => {
    const numbers = (each: number, row: number) =>
      new THREE.Float32BufferAttribute(Array.from({ length: count * each }, (_, i) => random(i, row)), each);
    return new THREE.BufferGeometry().setAttribute('position', numbers(3, 3)).setAttribute('seed', numbers(1, 5));
  }, [count]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: forgeTime,
          uBox: { value: new THREE.Vector3(...box) },
          uColor: { value: new THREE.Color(color) },
          uSize: { value: 0 },
        },
        vertexShader: /* glsl */ `
          attribute float seed;
          uniform float uTime, uSize;
          uniform vec3 uBox;
          varying float vBright;
          void main() {
            ${PATH[kind]}
            vec4 seen = modelViewMatrix * vec4(place * uBox, 1.0);
            gl_Position = projectionMatrix * seen;
            gl_PointSize = uSize * (0.5 + seed) / -seen.z;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vBright;
          uniform vec3 uColor;
          void main() {
            float edge = length(gl_PointCoord - 0.5) * 2.0;
            gl_FragColor = vec4(uColor * vBright * smoothstep(1.0, 0.0, edge), 1.0);
          }
        `,
      }),
    [kind, color, ...box],
  );
  useEffect(() => () => material.dispose(), [material]);
  material.uniforms.uSize.value = size * height;

  if (kind === 'ember' && prefersReducedMotion()) return null;
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
