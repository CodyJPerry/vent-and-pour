import * as THREE from 'three';
import woodColor from './textures/brown_planks_03_c.webp';
import woodNormal from './textures/brown_planks_03_n.webp';
import woodRoughness from './textures/brown_planks_03_r.webp';
import wallColor from './textures/medieval_blocks_03_c.webp';
import wallNormal from './textures/medieval_blocks_03_n.webp';
import wallRoughness from './textures/medieval_blocks_03_r.webp';
import floorColor from './textures/monastery_stone_floor_c.webp';
import floorNormal from './textures/monastery_stone_floor_n.webp';
import floorRoughness from './textures/monastery_stone_floor_r.webp';
import sawnColor from './textures/rock_surface_c.webp';
import sawnNormal from './textures/rock_surface_n.webp';
import sawnRoughness from './textures/rock_surface_r.webp';
import roughColor from './textures/rock_08_c.webp';
import roughNormal from './textures/rock_08_n.webp';
import roughRoughness from './textures/rock_08_r.webp';

export interface TextureSet {
  map: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  roughnessMap: THREE.Texture | null;
}

const loader = new THREE.TextureLoader();

/** A picture that fails to load leaves plain color, never a broken screen. */
async function load(url: string): Promise<THREE.Texture | null> {
  try {
    const texture = await loader.loadAsync(url);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  } catch {
    return null;
  }
}

async function loadSet(color: string, normal: string, roughness: string): Promise<TextureSet> {
  const [map, normalMap, roughnessMap] = await Promise.all([load(color), load(normal), load(roughness)]);
  if (map) map.colorSpace = THREE.SRGBColorSpace;
  return { map, normalMap, roughnessMap };
}

/** Starts loading with the workbench, which waits for it before opening. */
export const surfaceTextures = Promise.all([
  loadSet(roughColor, roughNormal, roughRoughness),
  loadSet(sawnColor, sawnNormal, sawnRoughness),
  loadSet(wallColor, wallNormal, wallRoughness),
  loadSet(floorColor, floorNormal, floorRoughness),
  loadSet(woodColor, woodNormal, woodRoughness),
]).then(([rough, sawn, wall, floor, wood]) => ({ rough, sawn, wall, floor, wood }));
