import { type ReactNode, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Vec3 } from '../look/vectors';

export interface Copy {
  at: Vec3;
  rotation?: Vec3;
  scale?: Vec3;
}

/** Many copies of one small part, drawn together. The children are its shape and material. */
export function Copies({ copies, children }: { copies: readonly Copy[]; children: ReactNode }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const spot = new THREE.Object3D();
    copies.forEach(({ at, rotation = [0, 0, 0], scale = [1, 1, 1] }, i) => {
      spot.position.set(...at);
      spot.rotation.set(...rotation);
      spot.scale.set(...scale);
      spot.updateMatrix();
      mesh.current!.setMatrixAt(i, spot.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
    mesh.current!.computeBoundingSphere();
  }, [copies]);
  return (
    <instancedMesh key={copies.length} ref={mesh} args={[undefined, undefined, copies.length]}>
      {children}
    </instancedMesh>
  );
}
