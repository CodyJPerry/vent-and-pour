import { type DependencyList, useEffect, useMemo } from 'react';
import type * as THREE from 'three';

/** Makes a shape once, and frees its memory on the graphics card when it's replaced or no longer shown. */
export function useGeometry<Shape extends THREE.BufferGeometry>(make: () => Shape, deps: DependencyList): Shape {
  const shape = useMemo(make, deps);
  useEffect(() => () => shape.dispose(), [shape]);
  return shape;
}
