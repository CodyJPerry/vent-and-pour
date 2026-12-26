import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { random } from '../look/vectors';
import type { Mold } from '../rules/blocks';
import { smokePath } from '../rules/smoke';

const BLOCKS_PER_SECOND = 5.5;
const GONE_AFTER = 3.4;
const LATEST_START = 0.7;
/** The scene is asleep between moves, so the first frame can claim a long time has passed. */
const LONGEST_FRAME = 0.05;

const puffPicture = makePuffPicture();

/** One puff from every hollow block, climbing the way air would until it can't climb further. */
export function Smoke({ mold }: { mold: Mold }) {
  const puffs = useRef<THREE.Group>(null);
  const elapsed = useRef(0);
  const invalidate = useThree((state) => state.invalidate);
  const paths = useMemo(
    () =>
      [...mold.hollow].map(([id, position]) => ({
        delay: random(...position) * LATEST_START,
        stops: smokePath(mold.hollow, id).map((stop) => new THREE.Vector3(...mold.hollow.get(stop)!)),
      })),
    [mold],
  );
  useLayoutEffect(() => invalidate(), [invalidate]);

  useFrame((_, seconds) => {
    if (!puffs.current || elapsed.current > GONE_AFTER) return;
    elapsed.current += Math.min(seconds, LONGEST_FRAME);
    const fadeOut = THREE.MathUtils.clamp((GONE_AFTER - elapsed.current) * 1.4, 0, 1);
    puffs.current.children.forEach((child, i) => {
      const { delay, stops } = paths[i];
      const climbed = Math.max(0, elapsed.current - delay) * BLOCKS_PER_SECOND;
      const last = stops.length - 1;
      const from = Math.min(last, Math.floor(climbed));
      const puff = child as THREE.Sprite;
      puff.position.lerpVectors(stops[from], stops[Math.min(last, from + 1)], climbed % 1);
      puff.scale.setScalar(0.7 + Math.min(0.5, climbed * 0.05));
      puff.material.opacity = 0.85 * Math.min(1, climbed * 2) * fadeOut;
    });
    invalidate();
  });

  return (
    <group ref={puffs}>
      {paths.map((_, i) => (
        <Puff key={i} />
      ))}
    </group>
  );
}

/** Drawn over the stone, so smoke shows in rows the cut hides. */
export function Puff() {
  return (
    <sprite renderOrder={10}>
      <spriteMaterial map={puffPicture} transparent opacity={0} depthTest={false} depthWrite={false} />
    </sprite>
  );
}

function makePuffPicture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const brush = canvas.getContext('2d')!;
  const fade = brush.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2 - 1);
  fade.addColorStop(0, 'rgba(255, 252, 240, 0.95)');
  fade.addColorStop(0.5, 'rgba(255, 248, 225, 0.45)');
  fade.addColorStop(1, 'rgba(255, 248, 225, 0)');
  brush.fillStyle = fade;
  brush.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}
