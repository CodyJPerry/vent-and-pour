import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { random } from '../look/vectors';
import { prefersReducedMotion } from '../motion';

const COUNT = 70;
/** Size of one spark, in blocks. */
const SPARK = 0.08;

const VERTEX = /* glsl */ `
  attribute float seed;
  uniform float uTime, uScale;
  varying float vBright;
  void main() {
    float life = fract(uTime * (1.1 + seed) + seed * 7.0);
    float angle = position.x * 6.283;
    float speed = 0.7 + position.y * 1.9;
    vec3 place = vec3(cos(angle) * speed * life, (1.2 + position.z * 3.2) * life - 4.2 * life * life, sin(angle) * speed * life);
    vBright = (1.0 - life) * 2.2;
    vec4 seen = modelViewMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = ${SPARK} * (0.5 + seed) * uScale / -seen.z;
  }
`;
const FRAGMENT = /* glsl */ `
  varying float vBright;
  uniform float uPower;
  uniform vec3 uColor;
  void main() {
    float edge = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(uColor * vBright * uPower * smoothstep(1.0, 0.0, edge), 1.0);
  }
`;

/** Sparks thrown up at the pour hole while metal runs in. Always drawn, but black until then, so nothing pauses. */
export function Sparks({ isPouring, seconds }: { isPouring: boolean; seconds: number }) {
  const startedAt = useRef(0);
  const camera = useThree((state) => state.camera);
  const { height } = useThree((state) => state.size);
  const pixelRatio = useThree((state) => state.viewport.dpr);

  const geometry = useMemo(() => {
    const points = new THREE.BufferGeometry();
    const numbers = (each: number, row: number) =>
      new THREE.Float32BufferAttribute(Array.from({ length: COUNT * each }, (_, i) => random(i, row)), each);
    return points.setAttribute('position', numbers(3, 1)).setAttribute('seed', numbers(1, 2));
  }, []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uScale: { value: 1 },
          uPower: { value: 0 },
          uColor: { value: new THREE.Color('#ffb060') },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useLayoutEffect(() => {
    startedAt.current = performance.now();
  }, [isPouring]);

  useFrame(() => {
    const elapsed = (performance.now() - startedAt.current) / 1000;
    const { uTime, uScale, uPower } = material.uniforms;
    uTime.value = elapsed;
    uPower.value = isPouring && elapsed < seconds && !prefersReducedMotion() ? 1 : 0;
    // How many pixels one block covers, one block away from the camera.
    uScale.value = (camera.projectionMatrix.elements[5] * height * pixelRatio) / 2;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
