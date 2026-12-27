import { useFrame } from '@react-three/fiber';
import { use, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { layTexture, roundedBox } from '../look/shapes';
import { surfaceTextures } from '../look/surfaceTextures';
import { useGeometry } from '../look/useGeometry';
import { random } from '../look/vectors';
import { Copies, type Copy } from './Copies';
import { Flames } from './Flames';
import { Motes } from './Motes';
import { forgeTime } from './forgeTime';

const FIRE_POWER = 210;
const ARCH_STONES = 13;
const ARCH_RADIUS = 3.62;
const ARCH_BASE = 2.2;
const COALS = 46;
/** Coals come in a few heats, from nearly black to orange. */
const COAL_HEATS = [0.12, 0.37, 0.62, 0.87];

/** The back wall, with a fire burning under a stone arch. */
export function Hearth({ isPhone }: { isPhone: boolean }) {
  const light = useRef<THREE.PointLight>(null);
  const { wall, rough } = use(surfaceTextures);
  const wallShape = useGeometry(() => layTexture(new THREE.PlaneGeometry(70, 34), 9), []);
  const chimney = useGeometry(chimneyShape, []);
  const arch = useGeometry(archShape, []);
  const sill = useGeometry(() => roundedBox(8.2, 0.75, 2.4, 0.12), []);
  const coals = useMemo(sortCoals, []);

  useFrame(() => {
    const t = forgeTime.value;
    const flicker = Math.sin(t * 7) * 0.05 + Math.sin(t * 13.7) * 0.06 + Math.sin(t * 3.1) * 0.05;
    light.current!.intensity = FIRE_POWER * (1 + flicker);
  });

  return (
    <>
      <mesh geometry={wallShape} position={[0, 14, 0]} receiveShadow>
        <meshStandardMaterial {...wall} color="#8f949f" normalScale={[1.5, 1.5]} roughness={1} />
      </mesh>
      <mesh position={[0, 3, 0.05]}>
        <planeGeometry args={[6.4, 6]} />
        <meshBasicMaterial color="#2a0b03" />
      </mesh>
      <mesh geometry={chimney} receiveShadow>
        <meshStandardMaterial {...wall} color="#b3aeb0" normalScale={[1.6, 1.6]} roughness={1} />
      </mesh>
      <mesh geometry={arch}>
        <meshStandardMaterial {...rough} vertexColors />
      </mesh>
      <mesh geometry={sill} position={[0, 0.35, 1.5]} receiveShadow>
        <meshStandardMaterial {...rough} color="#c9bdb5" />
      </mesh>
      {coals.map((copies, i) => (
        <Copies key={i} copies={copies}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#1c0f0c"
            emissive="#ff3c00"
            emissiveIntensity={COAL_HEATS[i] ** 2 * 3.2}
            roughness={1}
            flatShading
          />
        </Copies>
      ))}
      <group position={[0, 0.8, 0.9]}>
        <Flames />
      </group>
      <group position={[0, 1.4, 1.6]}>
        <Motes kind="ember" count={isPhone ? 40 : 90} box={[6, 11, 3]} size={0.05} color="#ff7a26" />
      </group>
      <pointLight ref={light} position={[0, 2.8, 4]} color="#ff7a30" distance={40} intensity={FIRE_POWER} />
    </>
  );
}

/** A chimney breast with an arched opening for the fire. */
function chimneyShape() {
  const outline = new THREE.Shape();
  outline.moveTo(-5.2, 0);
  const corners = [[5.2, 0], [5.2, 7.6], [3.6, 9.2], [3.6, 20], [-3.6, 20], [-3.6, 9.2], [-5.2, 7.6]];
  for (const [x, y] of corners) outline.lineTo(x, y);
  outline.closePath();

  const opening = new THREE.Path();
  opening.moveTo(-3.1, 0.6);
  opening.lineTo(3.1, 0.6);
  opening.lineTo(3.1, ARCH_BASE);
  opening.absarc(0, ARCH_BASE, 3.1, 0, Math.PI, false);
  opening.closePath();
  outline.holes.push(opening);

  const edges = { bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 20 };
  return layTexture(new THREE.ExtrudeGeometry(outline, { depth: 1.9, ...edges }), 5.5);
}

/** The ring of stones around the opening, joined into one shape. Each has its own size, shade and patch of rock. */
function archShape() {
  const stones = Array.from({ length: ARCH_STONES }, (_, i) => {
    const angle = (i / (ARCH_STONES - 1)) * Math.PI;
    const stone = roundedBox(1.15, 0.93 + random(i, 3) * 0.06, 0.7 + random(i) * 0.3, 0.1);
    layTexture(stone.translate(i * 3, 0, 0), 3).translate(-i * 3, 0, 0);
    stone.rotateZ(angle).translate(Math.cos(angle) * ARCH_RADIUS, ARCH_BASE + Math.sin(angle) * ARCH_RADIUS, 2);
    const shade = 0.8 + random(i, 8) * 0.35;
    const colors = Array.from({ length: stone.attributes.position.count }, () => [shade, shade * 0.95, shade * 0.9]);
    return stone.setAttribute('color', new THREE.Float32BufferAttribute(colors.flat(), 3));
  });
  const joined = mergeGeometries(stones);
  stones.forEach((stone) => stone.dispose());
  return joined;
}

function sortCoals(): Copy[][] {
  const heaps: Copy[][] = COAL_HEATS.map(() => []);
  for (let i = 0; i < COALS; i++) {
    const size = 0.22 + random(i, 4) * 0.36;
    heaps[Math.floor(random(i, 5) * COAL_HEATS.length)].push({
      at: [(random(i, 1) - 0.5) * 5.6, 0.7 + random(i, 2) * 0.6, 0.2 + random(i, 3) * 1.5],
      rotation: [i, i * 2, 0],
      scale: [size, size, size],
    });
  }
  return heaps;
}
