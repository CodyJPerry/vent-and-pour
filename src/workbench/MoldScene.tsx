import { Canvas, useThree } from '@react-three/fiber';
import { use, useLayoutEffect, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { Lens, PIXEL_RATIO, quality } from '../forge/Lens';
import { Room } from '../forge/Room';
import { Table } from '../forge/Table';
import { ForgeReflections } from '../look/ForgeReflections';
import { surfaceTextures } from '../look/surfaceTextures';
import type { Vec3 } from '../look/vectors';
import { prefersReducedMotion } from '../motion';
import { type BlockId, positionOf } from '../rules/blocks';
import { FinishedRelic } from './FinishedRelic';
import { FlyingStone } from './FlyingStone';
import { FrameMeter } from './FrameMeter';
import { PouringPot } from './PouringPot';
import { Rolling } from './Rolling';
import { SpareParts, StoneMold } from './StoneMold';
import { WoodenPattern } from './WoodenPattern';
import { type Workbench, moldSize } from './benchState';
import { fillingSeconds } from './fillTiming';

const BACKGROUND = '#120e0d';
const PHONE_WIDTH = 760;
/** From the top of the hollow to the pot. */
const POT_LIFT = 2.5;
const VIEW_FROM = new THREE.Vector3(0.34, 0.5, 1).normalize();

interface Props {
  bench: Workbench;
  onTap: (block: BlockId) => void;
  /** When given, the scene draws constantly and reports its speed and quality level. */
  onFrameRate?: (text: string) => void;
}

export default function MoldScene({ bench, onTap, onFrameRate }: Props) {
  const textures = use(surfaceTextures);
  const level = useSyncExternalStore(quality.subscribe, quality.level);
  const isPhone = useIsPhone();
  const isCast = bench.phase === 'cast';
  const [columns, height, rows] = moldSize(isCast ? bench.relic.mold : bench.mold);
  const [stoneColumns, stoneHeight, stoneRows] = moldSize(bench.mold);
  // The stone is one block thicker than the hollow on every side. A finished relic has only a little room around it.
  const margin = isCast ? 0.02 : 1;
  const reach = Math.hypot(columns + 2, height + 2, rows + 2) / 2;
  const table = -(height / 2 + margin);

  const { mold, holes, result } = bench;
  const pourHole = !isCast && holes.pour ? positionOf(mold.hollow, holes.pour) : null;
  const pot: Vec3 | null = pourHole && [
    pourHole[0] - (stoneColumns - 1) / 2,
    stoneHeight / 2 + POT_LIFT,
    pourHole[2] - (stoneRows - 1) / 2,
  ];

  return (
    <Canvas
      shadows="percentage"
      dpr={PIXEL_RATIO[level]}
      camera={{ fov: 32 }}
      // The fire never stops moving, unless the player prefers it still.
      frameloop={onFrameRate || !prefersReducedMotion() ? 'always' : 'demand'}
    >
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={['#1a100c', reach * 5, reach * 13]} />
      <Lens hasGlow={level < 2} isPhone={isPhone} />
      <View reach={reach * (isCast ? 0.86 : 1)} lift={isCast ? 0.06 : 0} />
      <ForgeReflections />
      <hemisphereLight args={['#8fa6c8', '#4a2412', 0.5]} />
      <spotLight
        position={[reach * 1.3, reach * 2.6, reach * 1.9]}
        angle={0.6}
        penumbra={0.9}
        intensity={reach * reach * 40}
        color="#fff0dc"
        castShadow
        shadow-mapSize={isPhone ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
      <directionalLight position={[8, 7, -9]} intensity={1.9} color="#8fb8f0" />
      <directionalLight position={[-9, 2, 1]} intensity={0.45} color="#ff7a30" />

      {isCast ? (
        // Stands in for the metal's light. If the number of lights changed, every surface would prepare again.
        <pointLight intensity={0} />
      ) : (
        <Rolling lastMove={bench.lastMove}>
          <StoneMold bench={bench} textures={textures} onTap={onTap} />
        </Rolling>
      )}
      <FinishedRelic relic={bench.relic} isShown={isCast} isHot={bench.result !== null} />
      <FlyingStone
        size={[stoneColumns + 2, stoneHeight + 2, stoneRows + 2]}
        isFlying={isCast && bench.result !== null}
        texture={textures.rough}
      />
      <SpareParts />
      <PouringPot
        over={pot}
        isPouring={bench.phase === 'pouring'}
        seconds={result ? fillingSeconds(mold, result) : 0}
      />
      <Room floor={table - 1} reach={reach} isPhone={isPhone} />
      <group position={[0, table, 0]}>
        <Table radius={reach * 1.12} thickness={1} rivets={24} />
      </group>
      {!isPhone && <WoodenPattern bench={bench} table={table} reach={reach} isShown={!isCast} />}
      {onFrameRate && (
        <FrameMeter onReading={(text) => onFrameRate(level ? `${text}, lowered ${level} of 3` : text)} />
      )}
    </Canvas>
  );
}

const narrowScreen = matchMedia(`(max-width: ${PHONE_WIDTH - 1}px)`);
function useIsPhone() {
  return useSyncExternalStore(
    (onChange) => {
      narrowScreen.addEventListener('change', onChange);
      return () => narrowScreen.removeEventListener('change', onChange);
    },
    () => narrowScreen.matches,
  );
}

/** Keeps the whole mold in frame at any window size. `lift` raises it, as a share of the window's height. */
function View({ reach, lift }: { reach: number; lift: number }) {
  const camera = useThree((state) => state.camera);
  const { width, height } = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const isPhone = width < PHONE_WIDTH;
    const radius = reach * (isPhone ? 1.12 : 1.22);
    const fit = Math.min(1, (width / height) * 1.06);
    const distance = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) / fit;
    camera.position.copy(VIEW_FROM).multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, ((isPhone ? 0.02 : -0.012) + lift) * height, width, height);
    invalidate();
  }, [camera, width, height, reach, lift, invalidate]);
  return null;
}
