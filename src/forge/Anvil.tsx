import { use } from 'react';
import * as THREE from 'three';
import { hammeredMetal } from '../look/hammeredMetal';
import { IRON } from '../look/shapes';
import { surfaceTextures } from '../look/surfaceTextures';
import { useGeometry } from '../look/useGeometry';

const HOOPS = [0.4, 1.25];

/** An anvil on a wooden stump bound with iron. */
export function Anvil() {
  const { wood } = use(surfaceTextures);
  const shape = useGeometry(anvilShape, []);
  return (
    <>
      <mesh geometry={shape} receiveShadow>
        <meshStandardMaterial {...IRON} bumpMap={hammeredMetal()} bumpScale={1.2} />
      </mesh>
      <mesh position={[0, 0.82, 0]} receiveShadow>
        <cylinderGeometry args={[1.15, 1.3, 1.64, 20]} />
        <meshStandardMaterial {...wood} color="#a8815f" />
      </mesh>
      {HOOPS.map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.27 - (y - 0.4) * 0.08, 0.07, 6, 28]} />
          <meshStandardMaterial {...IRON} />
        </mesh>
      ))}
    </>
  );
}

/** The side of an anvil, with its horn on the left, given some depth. */
function anvilShape() {
  const side = new THREE.Shape();
  side.moveTo(-1.1, 0);
  side.lineTo(1.1, 0);
  side.lineTo(1.05, 0.28);
  side.quadraticCurveTo(0.45, 0.4, 0.45, 0.75);
  side.quadraticCurveTo(0.5, 1.02, 1.15, 1.1);
  side.lineTo(1.2, 1.6);
  side.lineTo(-1.15, 1.6);
  side.quadraticCurveTo(-1.9, 1.58, -2.35, 1.45);
  side.quadraticCurveTo(-1.5, 1.05, -0.7, 1.02);
  side.quadraticCurveTo(-0.42, 0.95, -0.45, 0.7);
  side.quadraticCurveTo(-0.5, 0.4, -1.05, 0.28);
  side.closePath();
  const edges = { bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 3, curveSegments: 14 };
  return new THREE.ExtrudeGeometry(side, { depth: 0.6, ...edges }).translate(0, 1.7, -0.3);
}
