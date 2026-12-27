import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { TextureSet } from '../look/surfaceTextures';
import { type Vec3, random } from '../look/vectors';
import { prefersReducedMotion } from '../motion';

const PIECES = 60;
const FLY_SECONDS = 2.2;
/** Pieces shrink away at the end, so none of them vanish at full size. */
const SHRINK_SECONDS = 0.5;
const LIFT = 2.4;
const FALL = 6.5;
const HIDDEN = 0.0001;

interface Props {
  /** Width, height and depth of the stone that breaks. */
  size: Vec3;
  isFlying: boolean;
  texture: TextureSet;
}

/** The mold bursting outward. It's one drawing for all the pieces, made ready while the game loads. */
export function FlyingStone({ size: [width, height, depth], isFlying, texture }: Props) {
  const group = useRef<THREE.Group>(null);
  const pieces = useRef<THREE.InstancedMesh>(null);
  const startedAt = useRef<number | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  const paths = useMemo(() => breakStone([width / 2, height / 2, depth / 2]), [width, height, depth]);

  useLayoutEffect(() => {
    startedAt.current = isFlying && !prefersReducedMotion() ? performance.now() : null;
    placePieces(pieces.current!, paths, 0);
    group.current!.scale.setScalar(startedAt.current === null ? HIDDEN : 1);
    invalidate();
  }, [isFlying, paths, invalidate]);

  useFrame(() => {
    if (startedAt.current === null) return;
    const seconds = (performance.now() - startedAt.current) / 1000;
    if (seconds < FLY_SECONDS) {
      placePieces(pieces.current!, paths, seconds);
    } else {
      startedAt.current = null;
      group.current!.scale.setScalar(HIDDEN);
    }
    invalidate();
  });

  return (
    <group ref={group} scale={HIDDEN}>
      <instancedMesh ref={pieces} args={[undefined, undefined, PIECES]} frustumCulled={false}>
        <dodecahedronGeometry args={[0.6, 0]} />
        <meshStandardMaterial {...texture} color="#a8a2a6" roughness={1} flatShading />
      </instancedMesh>
    </group>
  );
}

interface Path {
  start: Vec3;
  speed: Vec3;
  scale: Vec3;
  spin: number;
}

/** Pieces start on the outside of the stone and fly away from its middle. */
function breakStone(half: Vec3): Path[] {
  return Array.from({ length: PIECES }, (_, i) => {
    const start = half.map((reach, axis) => (random(i, axis, 1) * 2 - 1) * reach) as Vec3;
    const side = i % 3;
    start[side] = (start[side] < 0 ? -1 : 1) * half[side];
    const pace = (2.2 + random(i, 5) * 3) / Math.hypot(...start);
    return {
      start,
      speed: [start[0] * pace, start[1] * pace + LIFT, start[2] * pace],
      scale: [0.3 + random(i, 6) * 1.3, 0.25 + random(i, 7) * 1.3, 0.15 + random(i, 8) * 0.35],
      spin: random(i, 9) * 5,
    };
  });
}

const piece = new THREE.Object3D();

function placePieces(pieces: THREE.InstancedMesh, paths: Path[], seconds: number) {
  const size = Math.min(1, (FLY_SECONDS - seconds) / SHRINK_SECONDS);
  paths.forEach(({ start, speed, scale, spin }, i) => {
    piece.position.set(
      start[0] + speed[0] * seconds,
      start[1] + speed[1] * seconds - FALL * seconds * seconds,
      start[2] + speed[2] * seconds,
    );
    piece.rotation.set(spin * seconds, spin * 0.7 * seconds, 0);
    piece.scale.set(...scale).multiplyScalar(size);
    piece.updateMatrix();
    pieces.setMatrixAt(i, piece.matrix);
  });
  pieces.instanceMatrix.needsUpdate = true;
}
