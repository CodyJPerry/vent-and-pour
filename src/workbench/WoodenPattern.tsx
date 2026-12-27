import { use, useDeferredValue } from 'react';
import { Prop } from '../forge/Prop';
import { Table } from '../forge/Table';
import { softBlocks } from '../look/softBlocks';
import { surfaceTextures } from '../look/surfaceTextures';
import { useGeometry } from '../look/useGeometry';
import { type Vec3, random } from '../look/vectors';
import { Engraving } from './Engraving';
import { Rolling } from './Rolling';
import { type Workbench, moldSize } from './benchState';

const SCALE = 0.42;
const showAll = () => true;
/** The barrel model is this tall. */
const BARREL_HEIGHT = 0.872;

interface Props {
  bench: Workbench;
  /** The height of the main table, and how far the mold reaches from its middle. */
  table: number;
  reach: number;
  isShown: boolean;
}

/** The whole relic in carved wood, on a barrel beside the stone. It tips with the mold, so the cut hides nothing. */
export function WoodenPattern({ bench, table, reach, isShown }: Props) {
  // Shaping the wood takes a moment, so the stone moves first and this follows a frame later.
  const { mold, lastMove } = useDeferredValue(bench);
  const { wood } = use(surfaceTextures);
  const [columns, height, rows] = moldSize(mold);
  const center: Vec3 = [-(columns - 1) / 2, -(height - 1) / 2, -(rows - 1) / 2];
  const shape = useGeometry(
    () =>
      softBlocks(mold.hollow.values() as Iterable<Vec3>, {
        radius: 0.13,
        seam: 0.4,
        cornerShade: 0.85,
        textureSize: 5,
        group: () => 'all' as const,
        tint: (block) => 0.85 + random(...block) * 0.3,
      }).get('all')!,
    [mold],
  );
  const stand = reach * 0.46;
  return (
    <group position={[reach * 1.5, table, reach * 0.05]}>
      <group visible={isShown}>
        <group position={[0, stand + (height * SCALE) / 2, 0]} rotation={[0, -0.35, 0]} scale={SCALE}>
          <Rolling lastMove={lastMove}>
            <group position={center}>
              <mesh geometry={shape} castShadow receiveShadow>
                <meshStandardMaterial {...wood} vertexColors color="#d3a988" roughness={0.8} />
              </mesh>
              <Engraving engraved={mold.engraved} isShown={showAll} onRelic />
            </group>
          </Rolling>
        </group>
        <group position={[0, stand, 0]}>
          <Table radius={Math.max(columns, rows) * SCALE * 0.6 + 0.3} thickness={0.3} rivets={12} />
        </group>
        <Prop name="wine_barrel_01" position={[0, -1, 0]} scale={(stand + 0.72) / BARREL_HEIGHT} />
      </group>
      {/* Outside the group, because hiding a light makes every surface prepare again. */}
      <pointLight
        position={[reach * -0.15, reach * 1.15, reach * 0.7]}
        intensity={isShown ? reach * reach * 1.1 : 0}
        distance={reach * 1.3}
        color="#ffd9ac"
      />
    </group>
  );
}
