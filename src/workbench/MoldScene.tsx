import { Canvas, useThree } from '@react-three/fiber';
import { use, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { ForgeReflections } from '../look/ForgeReflections';
import { stoneTextures } from '../look/stoneTextures';
import type { BlockId } from '../rules/blocks';
import { FinishedRelic } from './FinishedRelic';
import { FlyingStone } from './FlyingStone';
import { FrameMeter } from './FrameMeter';
import { Rolling } from './Rolling';
import { SpareParts, StoneMold } from './StoneMold';
import { type Workbench, moldSize } from './benchState';

const BACKGROUND = '#120e0d';
const PHONE_WIDTH = 760;
const VIEW_FROM = new THREE.Vector3(0.34, 0.5, 1).normalize();

interface Props {
  bench: Workbench;
  onTap: (block: BlockId) => void;
  /** When given, the scene draws constantly and reports its speed. */
  onFrameRate?: (text: string) => void;
}

export default function MoldScene({ bench, onTap, onFrameRate }: Props) {
  const textures = use(stoneTextures);
  const isCast = bench.phase === 'cast';
  const [columns, height, rows] = moldSize(isCast ? bench.relic.mold : bench.mold);
  const [stoneColumns, stoneHeight, stoneRows] = moldSize(bench.mold);
  // The stone is one block thicker than the hollow on every side. A finished relic has only a little room around it.
  const margin = isCast ? 0.02 : 1;
  const reach = Math.hypot(columns + 2, height + 2, rows + 2) / 2;
  const floor = -(height / 2 + margin);

  return (
    <Canvas shadows="percentage" dpr={[1, 2]} camera={{ fov: 32 }} frameloop={onFrameRate ? 'always' : 'demand'}>
      <color attach="background" args={[BACKGROUND]} />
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
        shadow-mapSize={innerWidth < PHONE_WIDTH ? [1024, 1024] : [2048, 2048]}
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
      {/* Plain ground to catch the shadow until the forge room arrives. */}
      <mesh position={[0, floor, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[reach * 1.3, 56]} />
        <meshStandardMaterial color="#3b302a" roughness={0.95} />
      </mesh>
      {onFrameRate && <FrameMeter onReading={onFrameRate} />}
    </Canvas>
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
