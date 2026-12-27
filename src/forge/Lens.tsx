import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { prefersReducedMotion } from '../motion';
import { forgeTime } from './forgeTime';
import { createStepDown } from './stepDown';

/** Only colors brighter than white spill light. Fire and molten metal are, and the markers never are. */
const GLOW = { strength: 0.3, radius: 0.5, threshold: 1.05 };
/** A moment with full flames, for players who prefer no motion. */
const STILL_MOMENT = 3;
const LONGEST_FRAME = 0.05;
const SMOOTHING = { phone: 2, desktop: 4 };

/** Add ?look=full to the address to keep the best quality, for screenshots. */
const KEEP_FULL_LOOK = new URLSearchParams(location.search).get('look') === 'full';

/** One for the whole visit, so a slow device isn't measured again for every relic. */
export const quality = createStepDown({ hasSharpScreen: devicePixelRatio > 1 });
/** How many pixels to draw for each point on the screen. */
export const PIXEL_RATIO: Record<ReturnType<typeof quality.level>, number | [number, number]> = {
  0: [1, 2],
  1: 1,
  2: 1,
  3: 0.7,
};

/** Draws every frame, adding the glow around fire and molten metal. */
export function Lens({ hasGlow, isPhone }: { hasGlow: boolean; isPhone: boolean }) {
  const { gl, scene, camera, size } = useThree();
  const pixelRatio = useThree((state) => state.viewport.dpr);

  const composer = useMemo(() => {
    const samples = isPhone ? SMOOTHING.phone : SMOOTHING.desktop;
    // Half floats can hold colors brighter than white, which the glow looks for.
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples });
    const made = new EffectComposer(gl, target);
    made.addPass(new RenderPass(scene, camera));
    made.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), GLOW.strength, GLOW.radius, GLOW.threshold));
    made.addPass(new OutputPass());
    return made;
  }, [gl, scene, camera, isPhone]);
  useEffect(
    () => () => {
      composer.passes.forEach((pass) => pass.dispose());
      composer.dispose();
    },
    [composer],
  );
  useEffect(() => {
    composer.setPixelRatio(pixelRatio);
    composer.setSize(size.width, size.height);
  }, [composer, size, pixelRatio]);
  useEffect(() => quality.restart(), []);

  // A number above 0 tells react-three-fiber that this does the drawing.
  useFrame((_, seconds) => {
    if (prefersReducedMotion()) {
      forgeTime.value = STILL_MOMENT;
    } else {
      forgeTime.value += Math.min(seconds, LONGEST_FRAME);
      // Without motion the scene sleeps between changes, so gaps say nothing about speed.
      if (!KEEP_FULL_LOOK) quality.addFrame(seconds);
    }
    if (hasGlow) composer.render();
    else gl.render(scene, camera);
  }, 1);
  return null;
}
