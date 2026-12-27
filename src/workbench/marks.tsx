import * as THREE from 'three';

/** Each mark has its own shape, so none of them depends on color. */

/** Keeps a marker no brighter than white, however it's lit, so it never picks up the glow meant for fire and metal. */
function withoutGlow(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    'outgoingLight = min(outgoingLight, vec3(1.0));\n#include <opaque_fragment>',
  );
}

/** A dead end: a ring with a dot in it. Lies flat on the stone, or stands up inside the cut. */
export function DeadEndRing({ standing = false }: { standing?: boolean }) {
  return (
    <group rotation={[standing ? 0 : -Math.PI / 2, 0, 0]}>
      <mesh>
        <ringGeometry args={[0.21, 0.32, 28]} />
        <meshBasicMaterial color="#fff6e2" />
      </mesh>
      <mesh>
        <circleGeometry args={[0.1, 16]} />
        <meshBasicMaterial color="#fff6e2" />
      </mesh>
    </group>
  );
}

const BUBBLES = [
  { at: [-0.17, 0.12, 0.1], radius: 0.2 },
  { at: [0.17, 0.2, -0.05], radius: 0.15 },
  { at: [0.08, -0.13, 0.12], radius: 0.24 },
] as const;

/** Trapped air: three round bubbles. */
export function Bubbles() {
  return BUBBLES.map(({ at, radius }) => (
    <mesh key={radius} position={at}>
      <sphereGeometry args={[radius, 20, 14]} />
      <meshStandardMaterial
        color="#b9e6df"
        emissive="#3f9a90"
        emissiveIntensity={0.35}
        roughness={0.2}
        metalness={0.1}
        envMapIntensity={0.6}
        onBeforeCompile={withoutGlow}
      />
    </mesh>
  ));
}

/** Set iron: a six-pointed frost star. */
export function FrostStar() {
  return [0, 1, 2].map((arm) => (
    <mesh key={arm} rotation={[0, 0, THREE.MathUtils.degToRad(60 * arm)]}>
      <boxGeometry args={[0.72, 0.085, 0.085]} />
      <meshStandardMaterial
        color="#cfe2f6"
        emissive="#6f9fd6"
        emissiveIntensity={0.5}
        onBeforeCompile={withoutGlow}
      />
    </mesh>
  ));
}
