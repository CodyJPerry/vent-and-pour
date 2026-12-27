import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Copies, type Copy } from '../forge/Copies';
import { hammeredMetal } from '../look/hammeredMetal';
import { moltenMetal } from '../look/moltenMetal';
import { IRON } from '../look/shapes';
import type { Vec3 } from '../look/vectors';
import { prefersReducedMotion } from '../motion';

const POURING_TILT = -1.25;
/** The metal runs once the pot has tipped this far. */
const SPILLING_TILT = -0.8;
const TIP_SPEED = 6;
const LONGEST_FRAME = 0.05;
const LIGHT = { hanging: 12, pouring: 34 };
/** The pot hangs this far to the left of the pour hole, so the stream lands in it. */
const REACH = 1.45;
const HIDDEN = 0.0001;

/** Half the pot from the side: up the outside, over the rim and down inside. */
const PROFILE = [
  [0, 0], [0.62, 0], [0.72, 0.05], [1, 0.5], [1.06, 1.28],
  [1.14, 1.34], [1.12, 1.42], [1, 1.42], [0.93, 1.3], [0.9, 1.1],
].map(([x, y]) => new THREE.Vector2(x, y));
const HOOPS = [0.55, 1.02];
const CHAIN: Copy[] = Array.from({ length: 26 }, (_, i) => ({
  at: [0, i * 0.36, 0],
  rotation: [0, ((i % 2) * Math.PI) / 2, 0],
  scale: [0.7, 1, 1],
}));

interface Props {
  /** Above the pour hole, or null while there isn't one. */
  over: Vec3 | null;
  isPouring: boolean;
  /** How long the metal runs. */
  seconds: number;
}

/** Hangs over the pour hole, then tips and pours. It's always there, but tiny until needed, so nothing pauses. */
export function PouringPot({ over, isPouring, seconds }: Props) {
  const pot = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const startedAt = useRef(0);
  const invalidate = useThree((state) => state.invalidate);
  const metal = useMemo(() => moltenMetal('iron'), []);
  useEffect(() => () => metal.material.dispose(), [metal]);
  useLayoutEffect(() => {
    startedAt.current = performance.now();
    invalidate();
  }, [isPouring, invalidate]);

  useFrame((_, step) => {
    const elapsed = (performance.now() - startedAt.current) / 1000;
    const isStill = prefersReducedMotion();
    const isRunning = isPouring && elapsed < seconds;
    const tilt = isRunning ? POURING_TILT : 0;
    const { rotation } = pot.current!;
    rotation.z += (tilt - rotation.z) * (isStill ? 1 : Math.min(1, Math.min(step, LONGEST_FRAME) * TIP_SPEED));
    const isSpilling = isRunning && rotation.z < SPILLING_TILT;
    stream.current!.scale.setScalar(isSpilling ? 1 : HIDDEN);
    light.current!.intensity = !over ? 0 : isSpilling ? LIGHT.pouring : LIGHT.hanging;
    metal.update(isStill ? 0 : (performance.now() / 1000) % 1000, 1);
  });

  return (
    <group position={over ? [over[0] - REACH, over[1], over[2]] : [0, 0, 0]} scale={over ? 1 : HIDDEN}>
      <group ref={pot}>
        <mesh castShadow>
          <latheGeometry args={[PROFILE, 36]} />
          <meshStandardMaterial
            {...IRON}
            color="#5d5654"
            roughness={0.6}
            bumpMap={hammeredMetal()}
            bumpScale={1.4}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 1.14, 0]} rotation={[-Math.PI / 2, 0, 0]} material={metal.material}>
          <circleGeometry args={[0.93, 28]} />
        </mesh>
        {HOOPS.map((y, i) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.02 + i * 0.04, 0.06, 8, 32]} />
            <meshStandardMaterial {...IRON} color="#7a7270" />
          </mesh>
        ))}
      </group>
      {/* The handle and chain stay upright while the pot tips. */}
      <mesh position={[0, 1.05, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[1.2, 0.055, 8, 28, Math.PI]} />
        <meshStandardMaterial {...IRON} />
      </mesh>
      <group position={[0, 2.42, 0]}>
        <Copies copies={CHAIN}>
          <torusGeometry args={[0.2, 0.055, 8, 16]} />
          <meshStandardMaterial {...IRON} />
        </Copies>
      </group>
      <mesh ref={stream} position={[1.4, -0.95, 0]} material={metal.material}>
        <cylinderGeometry args={[0.13, 0.17, 3.2, 12]} />
      </mesh>
      <pointLight ref={light} position={[0.4, 1.9, 0.6]} color="#ff8a35" distance={9} intensity={0} />
    </group>
  );
}
