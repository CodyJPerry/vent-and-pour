import { Canvas } from '@react-three/fiber';

/** Placeholder that proves 3D works. The real stone mold replaces it in DEV-190. */
export default function StoneBlock() {
  return (
    <Canvas frameloop="demand" camera={{ position: [3, 2.4, 4], fov: 32 }}>
      <hemisphereLight args={['#8fa6c8', '#4a2412', 1.2]} />
      <directionalLight position={[4, 6, 3]} intensity={2.6} color="#fff0dc" />
      <directionalLight position={[-5, -1, 2]} intensity={1.6} color="#ff7a30" />
      <mesh>
        <boxGeometry args={[1.5, 1.5, 1.5]} />
        <meshStandardMaterial color="#8d8a88" roughness={0.9} />
      </mesh>
    </Canvas>
  );
}
