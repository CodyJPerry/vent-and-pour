import type { ThreeElements } from '@react-three/fiber';
import { Suspense, use, useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

type PropName = 'cross_pein_hammer' | 'ornate_war_hammer' | 'wine_barrel_01' | 'wooden_bucket_01';
type Props = Omit<ThreeElements['group'], 'name'> & { name: PropName };

const models = new Map<PropName, Promise<THREE.Group | null>>();

/** A model that fails to load is left out. The game never needs one. */
function loadModel(name: PropName): Promise<THREE.Group | null> {
  const known = models.get(name);
  if (known) return known;
  const loading = new GLTFLoader()
    .loadAsync(`${import.meta.env.BASE_URL}props/${name}/${name}.gltf`)
    .then((file) => file.scene)
    .catch(() => null);
  models.set(name, loading);
  return loading;
}

/** Something standing in the room. It appears when it has loaded, and never holds up the game. */
export function Prop(props: Props) {
  return (
    <Suspense fallback={null}>
      <Model {...props} />
    </Suspense>
  );
}

function Model({ name, ...place }: Props) {
  const model = use(loadModel(name));
  // Copies share their shapes and pictures with the original.
  const copy = useMemo(() => model?.clone(), [model]);
  return (
    <group {...place}>{copy && <primitive object={copy} dispose={null} />}</group>
  );
}
