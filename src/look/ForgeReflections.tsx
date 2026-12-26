import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import type { Vec3 } from './vectors';

/** Glowing panels around the bench: fire low on the left, a cold window high up, and a warm lamp. */
const PANELS: { color: string; strength: number; at: Vec3; size: [number, number] }[] = [
  { color: '#ff6a1c', strength: 9, at: [-9, -1, -3], size: [7, 6] },
  { color: '#ffb878', strength: 7, at: [3, 8, 6], size: [5, 4] },
  { color: '#8db4e6', strength: 6, at: [9, 5, -4], size: [3, 8] },
  { color: '#ffe6cc', strength: 5, at: [2, 1.5, 11], size: [13, 3.2] },
  { color: '#cfdcf2', strength: 2.4, at: [9, 1, 6], size: [4, 9] },
  { color: '#5b4030', strength: 1, at: [0, -8, 0], size: [16, 16] },
];

/** The light that surfaces pick up from the forge around them. Drawn once, then reused. */
export function ForgeReflections() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const surroundings = new THREE.Scene();
    surroundings.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(20),
        new THREE.MeshBasicMaterial({ color: '#4a4644', side: THREE.BackSide }),
      ),
    );
    for (const { color, strength, at, size } of PANELS) {
      const material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(strength),
        side: THREE.DoubleSide,
      });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(...size), material);
      panel.position.set(...at);
      panel.lookAt(0, 0, 0);
      surroundings.add(panel);
    }
    const generator = new THREE.PMREMGenerator(gl);
    const target = generator.fromScene(surroundings, 0.02);
    scene.environment = target.texture;
    scene.environmentIntensity = 1.05;
    invalidate();
    return () => {
      scene.environment = null;
      target.dispose();
      generator.dispose();
      surroundings.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        object.material.dispose();
      });
    };
  }, [gl, scene, invalidate]);
  return null;
}
