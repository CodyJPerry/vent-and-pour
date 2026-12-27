import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../look/vectors';
import { type FaceId, type Position, faceId, neighbor } from '../rules/blocks';

/** Where the inlay sits, in blocks from the middle of each block. */
const INSIDE_MOLD = { lift: 0.47, color: '#6b3a0e', metalness: 0.35, roughness: 0.5 };
const ON_RELIC = {
  lift: 0.505,
  color: '#ffc85a',
  metalness: 0.7,
  roughness: 0.28,
  emissive: '#b06c0a',
  emissiveIntensity: 0.5,
};

/**
 * Inlay on the engraved faces: a stud per face, joined to its neighbors by lines. It's dark inside the mold and gold
 * on the finished relic.
 */
export function Engraving({
  engraved,
  isShown,
  onRelic = false,
}: {
  engraved: ReadonlySet<FaceId>;
  onRelic?: boolean;
  isShown: (block: Position, direction: Position) => boolean;
}) {
  const instances = useRef<THREE.InstancedMesh>(null);
  const { lift, ...material } = onRelic ? ON_RELIC : INSIDE_MOLD;
  const parts = useMemo(() => inlayParts(engraved, isShown, lift), [engraved, isShown, lift]);

  useLayoutEffect(() => {
    const mesh = instances.current;
    if (!mesh) return;
    parts.forEach((part, index) => mesh.setMatrixAt(index, part));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [parts]);

  if (parts.length === 0) return null;
  return (
    <instancedMesh key={parts.length} ref={instances} args={[undefined, undefined, parts.length]}>
      <boxGeometry />
      <meshStandardMaterial {...material} />
    </instancedMesh>
  );
}

function inlayParts(
  engraved: ReadonlySet<FaceId>,
  isShown: (block: Position, direction: Position) => boolean,
  lift: number,
) {
  const parts: THREE.Matrix4[] = [];
  const place = (at: Vec3, size: Vec3, turn: Vec3 = [0, 0, 0]) => {
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn));
    parts.push(new THREE.Matrix4().compose(new THREE.Vector3(...at), rotation, new THREE.Vector3(...size)));
  };

  for (const face of engraved) {
    const [block, direction] = face.split('|').map((id) => id.split(',').map(Number) as Vec3);
    if (!isShown(block, direction)) continue;
    const axis = direction.findIndex((n) => n !== 0);
    const center = block.map((n, i) => n + direction[i] * lift) as Vec3;

    const studSize: Vec3 = [0.34, 0.34, 0.34];
    const studTurn: Vec3 = [0, 0, 0];
    studSize[axis] = 0.05;
    studTurn[axis] = Math.PI / 4;
    place(center, studSize, studTurn);

    for (const along of [(axis + 1) % 3, (axis + 2) % 3]) {
      const towardNext: Vec3 = [0, 0, 0];
      towardNext[along] = 1;
      const next = neighbor(block, towardNext);
      if (!engraved.has(faceId(next, direction)) || !isShown(next, direction)) continue;
      const sideways = 3 - axis - along;
      for (const offset of [-0.1, 0.1]) {
        const at: Vec3 = [...center];
        at[along] += 0.5;
        at[sideways] += offset;
        const size: Vec3 = [0.05, 0.05, 0.05];
        size[along] = 1;
        size[axis] = 0.035;
        place(at, size);
      }
    }
  }
  return parts;
}
