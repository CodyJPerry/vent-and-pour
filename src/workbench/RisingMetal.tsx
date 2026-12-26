import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { moltenMetal } from '../look/moltenMetal';
import { prefersReducedMotion } from '../motion';
import { positionOf } from '../rules/blocks';
import type { Workbench } from './benchState';
import { COOL_SECONDS, FILL_SECONDS, fillStart } from './fillTiming';

/** Slightly larger than a block, so the metal covers the walls it touches. */
const COVER = 1.004;
const LIGHT_POWER = 24;
const clamp = THREE.MathUtils.clamp;

/** Metal climbing through the hollow, then losing its glow once the result is in. */
export function RisingMetal({ bench }: { bench: Workbench }) {
  const { mold, result, cut, phase, relic } = bench;
  const blocks = useRef<THREE.InstancedMesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const phaseStarted = useRef(0);
  const invalidate = useThree((state) => state.invalidate);

  const metal = useMemo(() => moltenMetal(relic.metal), [relic.metal]);
  useEffect(() => () => metal.material.dispose(), [metal]);
  const shown = useMemo(
    () =>
      (result?.filled ?? [])
        .map((id) => ({ position: positionOf(mold.hollow, id), start: result ? fillStart(mold, result, id) : 0 }))
        .filter(({ position }) => position[2] <= cut),
    [mold, result, cut],
  );

  useLayoutEffect(() => {
    phaseStarted.current = performance.now();
  }, [phase]);
  useLayoutEffect(() => invalidate(), [shown, phase, invalidate]);

  useFrame(() => {
    if (!light.current) return;
    if (!result || !blocks.current) {
      light.current.intensity = 0;
      return;
    }
    const isPouring = phase === 'pouring';
    const isStill = prefersReducedMotion();
    const now = performance.now() / 1000;
    const seconds = now - phaseStarted.current / 1000;
    const warmth = isPouring ? 1 : isStill ? 0 : clamp(1 - seconds / COOL_SECONDS, 0, 1);
    metal.update(isStill ? 0 : now % 1000, warmth);

    const matrix = new THREE.Matrix4();
    let newest = -Infinity;
    shown.forEach(({ position: [x, y, z], start }, i) => {
      const full = isPouring && !isStill ? clamp((seconds - start) / FILL_SECONDS, 0, 1) : 1;
      // Each block grows from its floor. An empty one shrinks to nothing.
      matrix.makeScale(full && COVER, full * COVER, full && COVER).setPosition(x, y - (1 - full) / 2, z);
      blocks.current!.setMatrixAt(i, matrix);
      if (full > 0 && start > newest) {
        newest = start;
        light.current!.position.set(x, y, z + 1);
      }
    });
    blocks.current.instanceMatrix.needsUpdate = true;
    light.current.intensity = newest > -Infinity ? LIGHT_POWER * warmth ** 2 : 0;
    if (isPouring || warmth > 0) invalidate();
  });

  return (
    <>
      {/* Always here, because adding a light makes every surface prepare again and pauses the game. */}
      <pointLight ref={light} color="#ff7420" distance={14} intensity={0} />
      {result && (
        <instancedMesh
          key={shown.length}
          ref={blocks}
          args={[undefined, undefined, shown.length]}
          material={metal.material}
          frustumCulled={false}
        >
          <boxGeometry />
        </instancedMesh>
      )}
    </>
  );
}

/** Lets the graphics card prepare the glow while the game loads. */
export function SpareMetal() {
  const material = useMemo(() => moltenMetal('bronze').material, []);
  return (
    <instancedMesh args={[undefined, undefined, 1]} material={material} frustumCulled={false}>
      <boxGeometry />
    </instancedMesh>
  );
}
