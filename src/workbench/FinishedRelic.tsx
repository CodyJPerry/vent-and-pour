import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { hammeredMetal } from '../look/hammeredMetal';
import { COLD_METAL } from '../look/moltenMetal';
import { softBlocks } from '../look/softBlocks';
import { type Vec3, random } from '../look/vectors';
import { prefersReducedMotion } from '../motion';
import type { Relic } from '../relics';
import { Engraving } from './Engraving';
import { moldSize } from './benchState';
import { COOL_SECONDS } from './fillTiming';

const TURN_SPEED = 0.3;
const FACING = -0.15;
const FIRST_GLOW = 2.6;
/** Keeps the turning steady after the browser pauses the page. */
const LONGEST_STEP = 0.1;
const showAll = () => true;

interface Props {
  relic: Relic;
  /** Until it's shown, the relic is drawn too small to see, so the graphics card has it ready. */
  isShown: boolean;
  /** Fresh from the mold, so still glowing. */
  isHot: boolean;
}

/** The finished relic, standing the way it was ordered, whichever way up it was cast. */
export function FinishedRelic({ relic, isShown, isHot }: Props) {
  const { mold, metal } = relic;
  const turning = useRef<THREE.Group>(null);
  const surface = useRef<THREE.MeshStandardMaterial>(null);
  const shownAt = useRef(0);
  const invalidate = useThree((state) => state.invalidate);

  const [columns, height, rows] = moldSize(mold);
  const center: Vec3 = [-(columns - 1) / 2, -(height - 1) / 2, -(rows - 1) / 2];
  const shape = useMemo(
    () =>
      softBlocks(mold.hollow.values() as Iterable<Vec3>, {
        radius: 0.15,
        seam: 0.28,
        cornerShade: 0.8,
        textureSize: 3.2,
        group: () => 'all' as const,
        tint: (block) => 0.9 + random(...block) * 0.16,
      }).get('all'),
    [mold],
  );
  useEffect(() => () => shape?.dispose(), [shape]);

  useLayoutEffect(() => {
    shownAt.current = performance.now();
    if (turning.current) turning.current.rotation.y = FACING;
    invalidate();
  }, [isShown, invalidate]);

  useFrame((_, step) => {
    if (!isShown || !turning.current || !surface.current) return;
    const isStill = prefersReducedMotion();
    const cooled = isHot && !isStill ? Math.min(1, (performance.now() - shownAt.current) / 1000 / COOL_SECONDS) : 1;
    surface.current.emissiveIntensity = FIRST_GLOW * (1 - cooled) ** 2.2;
    if (isStill) return;
    turning.current.rotation.y += Math.min(step, LONGEST_STEP) * TURN_SPEED;
    invalidate();
  });

  return (
    <group ref={turning} scale={isShown ? 1 : 0.0001}>
      <group position={center}>
        <mesh geometry={shape} castShadow receiveShadow>
          <meshStandardMaterial
            ref={surface}
            vertexColors
            color={COLD_METAL[metal]}
            metalness={1}
            roughness={metal === 'iron' ? 0.3 : 0.25}
            bumpMap={hammeredMetal()}
            bumpScale={1.7}
            emissive="#ff4a00"
            emissiveIntensity={0}
          />
        </mesh>
        <Engraving engraved={mold.engraved} isShown={showAll} onRelic />
      </group>
    </group>
  );
}
