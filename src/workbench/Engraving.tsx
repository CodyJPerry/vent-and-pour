import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../look/vectors';
import { type FaceId, type Position, faceId, neighbor } from '../rules/blocks';

const LIFT = 0.47;
const INK = '#6b3a0e';

/** Dark inlay on the engraved faces inside the mold: a stud per face, joined to its neighbors by lines. */
export function Engraving({
  engraved,
  isShown,
}: {
  engraved: ReadonlySet<FaceId>;
  isShown: (block: Position, direction: Position) => boolean;
}) {
  const instances = useRef<THREE.InstancedMesh>(null);
  const parts = useMemo(() => inlayParts(engraved, isShown), [engraved, isShown]);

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
      <meshStandardMaterial color={INK} metalness={0.35} roughness={0.5} />
    </instancedMesh>
  );
}

function inlayParts(engraved: ReadonlySet<FaceId>, isShown: (block: Position, direction: Position) => boolean) {
  const parts: THREE.Matrix4[] = [];
  const place = (at: Vec3, size: Vec3, turn: Vec3 = [0, 0, 0]) => {
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn));
    parts.push(new THREE.Matrix4().compose(new THREE.Vector3(...at), rotation, new THREE.Vector3(...size)));
  };

  for (const face of engraved) {
    const [block, direction] = face.split('|').map((id) => id.split(',').map(Number) as Vec3);
    if (!isShown(block, direction)) continue;
    const axis = direction.findIndex((n) => n !== 0);
    const center = block.map((n, i) => n + direction[i] * LIFT) as Vec3;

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
