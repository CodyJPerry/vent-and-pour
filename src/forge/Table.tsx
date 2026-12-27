import { memo, use, useMemo } from 'react';
import * as THREE from 'three';
import { hammeredMetal } from '../look/hammeredMetal';
import { IRON, layTexture } from '../look/shapes';
import { surfaceTextures } from '../look/surfaceTextures';
import { useGeometry } from '../look/useGeometry';
import { Copies, type Copy } from './Copies';

/** A round tabletop of planks, bound in riveted iron. Its top is at height 0. */
export const Table = memo(function Table(props: { radius: number; thickness: number; rivets: number }) {
  const { radius, thickness, rivets } = props;
  const { wood } = use(surfaceTextures);
  const top = useGeometry(() => layTexture(new THREE.CircleGeometry(radius, 56), Math.max(3, radius)), [radius]);
  const studs = useMemo<Copy[]>(
    () =>
      Array.from({ length: rivets }, (_, i) => {
        const angle = (i / rivets) * Math.PI * 2;
        const out = radius * 1.025;
        return { at: [Math.cos(angle) * out, -thickness / 2, Math.sin(angle) * out] };
      }),
    [radius, thickness, rivets],
  );
  return (
    <>
      <mesh geometry={top} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial {...wood} color="#c2a48a" />
      </mesh>
      <mesh position={[0, -thickness / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius * 1.01, radius * 1.03, thickness, 56, 1, true]} />
        <meshStandardMaterial {...IRON} bumpMap={hammeredMetal()} bumpScale={0.8} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 1.005, 0.07, 8, 72]} />
        <meshStandardMaterial {...IRON} roughness={0.3} />
      </mesh>
      <Copies copies={studs}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshStandardMaterial {...IRON} color="#77706c" />
      </Copies>
    </>
  );
});
