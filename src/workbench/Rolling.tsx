import { useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../look/vectors';
import type { Move } from '../rules/moving';
import type { Workbench } from './benchState';

const SECONDS = 0.42;
const QUARTER_TURN = Math.PI / 2;
/** The mold is asleep between moves, so the first frame can claim a long time has passed. */
const LONGEST_FRAME = 0.05;

const AXIS: Record<Move, Vec3> = {
  left: [0, 0, 1],
  right: [0, 0, -1],
  toward: [1, 0, 0],
  away: [-1, 0, 0],
  turnLeft: [0, 1, 0],
  turnRight: [0, -1, 0],
};

const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The rules move the mold at once. This shows it rolling in from where it was. */
export function Rolling({ lastMove, children }: { lastMove: Workbench['lastMove']; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const progress = useRef(1);
  const invalidate = useThree((state) => state.invalidate);

  const pose = () => {
    if (!lastMove) return;
    const remaining = (1 - progress.current) ** 3;
    group.current?.quaternion.setFromAxisAngle(
      new THREE.Vector3(...AXIS[lastMove.move]),
      -QUARTER_TURN * remaining,
    );
  };
  useLayoutEffect(() => {
    if (!lastMove) return;
    progress.current = prefersReducedMotion() ? 1 : 0;
    pose();
    invalidate();
  }, [lastMove]);
  useFrame((_, seconds) => {
    if (progress.current >= 1) return;
    progress.current = Math.min(1, progress.current + Math.min(seconds, LONGEST_FRAME) / SECONDS);
    pose();
    invalidate();
  });
  return <group ref={group}>{children}</group>;
}
