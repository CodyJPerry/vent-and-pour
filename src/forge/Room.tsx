import { memo, use } from 'react';
import * as THREE from 'three';
import { layTexture, roundedBox } from '../look/shapes';
import { surfaceTextures } from '../look/surfaceTextures';
import { useGeometry } from '../look/useGeometry';
import { Anvil } from './Anvil';
import { Hearth } from './Hearth';
import { Motes } from './Motes';
import { Prop } from './Prop';

/** The room was laid out around a mold this size. Bigger molds push the walls back. */
const USUAL_REACH = 6.2;

interface Props {
  /** The height of the flagstones. */
  floor: number;
  /** How far the mold reaches from its middle. */
  reach: number;
  isPhone: boolean;
}

/** The forge around the workbench. It's only scenery: nothing in it can be tapped. */
export const Room = memo(function Room({ floor, reach, isPhone }: Props) {
  const { floor: flagstones, wood } = use(surfaceTextures);
  const ground = useGeometry(() => layTexture(new THREE.PlaneGeometry(90, 90), 11), []);
  const crate = useGeometry(() => roundedBox(3, 2.6, 2.6, 0.06), []);
  return (
    <group position={[0, floor, 0]}>
      <mesh geometry={ground} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial {...flagstones} color="#8d9099" normalScale={[1.4, 1.4]} />
      </mesh>
      <group scale={Math.max(1, reach / USUAL_REACH)}>
        <group position={[-6.9, 0, -9.4]} rotation={[0, 0.36, 0]}>
          <Hearth isPhone={isPhone} />
        </group>
        <group position={[7.4, 0, -6.2]} rotation={[0, -0.45, 0]} scale={1.05}>
          <Anvil />
        </group>
        <Prop name="cross_pein_hammer" position={[7.7, 3.62, -6.05]} rotation={[Math.PI / 2, 0, 1.1]} scale={7} />
        <Prop name="wine_barrel_01" position={[4.1, 0, -8.6]} scale={4.2} />
        <Prop name="wooden_bucket_01" position={[1.1, 0, -5.7]} rotation={[0, 0.7, 0]} scale={4} />
        <Prop name="ornate_war_hammer" position={[2.7, 6.2, -12.1]} rotation={[0, 0.36, 2.5]} scale={6} />
        <mesh geometry={crate} position={[12.2, 1.3, -8]} rotation={[0, 0.3, 0]} receiveShadow>
          <meshStandardMaterial {...wood} color="#5f574f" />
        </mesh>
      </group>
      <group position={[0, 6, 0]}>
        <Motes kind="dust" count={isPhone ? 40 : 110} box={[26, 14, 16]} size={0.035} color="#a8784c" />
      </group>
    </group>
  );
});
