import * as THREE from 'three';
import type { Metal } from '../rules/pour';

const CRUST = new THREE.Color('#5a4236');
export const COLD_METAL: Record<Metal, THREE.Color> = {
  bronze: new THREE.Color('#ffc46b'),
  iron: new THREE.Color('#cfd6de'),
};

/** Smooth noise made on the graphics card, so the glow can move without new pictures. */
export const NOISE = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1) * 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float smoothNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float layeredNoise(vec3 p) {
    return smoothNoise(p) * 0.55 + smoothNoise(p * 2.1 + 7.0) * 0.3 + smoothNoise(p * 4.3 + 3.0) * 0.15;
  }
`;

const GLOW = /* glsl */ `
  float swirl = layeredNoise(vPlace * 1.5 + vec3(uTime * 0.12, -uTime * 0.35, uTime * 0.08));
  float flow = layeredNoise(vPlace * 2.4 - vec3(uTime * 0.1, uTime * 0.2, 0.0) + swirl * 2.0);
  vec3 hot = mix(vec3(0.75, 0.07, 0.005), vec3(2.1, 0.62, 0.06), smoothstep(0.3, 0.68, flow));
  hot = mix(hot, vec3(3.2, 1.75, 0.5), smoothstep(0.72, 1.0, smoothstep(0.3, 0.68, flow)) * 0.8);
  totalEmissiveRadiance += hot * uHeat * uHeat;
`;

/** Metal that glows from dark crust to white heat, then cools to its own color. */
export function moltenMetal(metal: Metal) {
  const heat = { value: 1 };
  const time = { value: 0 };
  const material = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.6 });
  material.color.copy(CRUST);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHeat = heat;
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 place = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          place = instanceMatrix * place;
        #endif
        vPlace = (modelMatrix * place).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPlace;\nuniform float uTime, uHeat;\n${NOISE}`)
      .replace('#include <emissivemap_fragment>', GLOW);
  };
  return {
    material,
    /** `warmth` runs from 1, molten, to 0, set. */
    update(seconds: number, warmth: number) {
      time.value = seconds;
      heat.value = warmth;
      material.color.lerpColors(COLD_METAL[metal], CRUST, warmth);
    },
  };
}
