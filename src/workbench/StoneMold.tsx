import type { ThreeEvent } from '@react-three/fiber';
import { useCallback, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { TextureSet } from '../look/surfaceTextures';
import type { Vec3 } from '../look/vectors';
import { prefersReducedMotion } from '../motion';
import { type BlockId, type Position, positionOf } from '../rules/blocks';
import { checkDrill, drillTargets } from '../rules/drilling';
import { closedDeadEnds } from '../rules/smoke';
import { type Workbench, isSmokeShowing, moldSize } from './benchState';
import { Engraving } from './Engraving';
import { Bubbles, DeadEndRing, FrostStar } from './marks';
import { RisingMetal, SpareMetal } from './RisingMetal';
import { Puff, Smoke } from './Smoke';
import { fillingSeconds } from './fillTiming';
import { ringBlocks } from './smokeRings';
import { frostedBlocks } from './statusText';
import { Sparks } from './Sparks';
import { shapeStone } from './stoneShape';

/** A finger moves a little while tapping. Anything further is a swipe. */
const TAP_PIXELS = 8;
/** Keeps the drill tiles just clear of the stone. */
const TILE_LIFT = 0.03;
const RING_LIFT = 0.12;
/** Sparks jump from the rim of the funnel. */
const SPARK_LIFT = 0.6;
/** A ring and a frost star in one block each take half of it, or they'd blur into one shape. */
const SHARED = { scale: 0.65, shift: 0.24 };

interface Props {
  bench: Workbench;
  textures: { rough: TextureSet; sawn: TextureSet };
  onTap: (block: BlockId) => void;
}

export function StoneMold({ bench, textures, onTap }: Props) {
  const { mold, cut, holes } = bench;
  const { rough, sawn } = textures;
  const [columns, height, rows] = moldSize(mold);
  const center: Vec3 = [-(columns - 1) / 2, -(height - 1) / 2, -(rows - 1) / 2];
  const top = height + 0.5;

  const parts = useMemo(() => shapeStone(mold, cut), [mold, cut]);
  useEffect(() => () => parts.forEach((geometry) => geometry.dispose()), [parts]);
  // A spot under the pointer can disappear without the pointer ever leaving it.
  useEffect(() => () => showCrosshair(false), [mold, cut]);

  const tappable = (block: BlockId) => ({
    onClick: (event: ThreeEvent<MouseEvent>) => {
      if (event.delta > TAP_PIXELS) return;
      event.stopPropagation();
      onTap(block);
    },
    onPointerOver: () => showCrosshair(true),
    onPointerOut: () => showCrosshair(false),
  });

  const isEngravingShown = useCallback(
    (block: Position, direction: Position) => block[2] <= cut && !(direction[2] === 1 && block[2] === cut),
    [cut],
  );
  const drillSpots = useMemo(() => drillTargets(mold), [mold]);
  const drilled = [...(holes.pour ? [holes.pour] : []), ...holes.vents];

  const closedEnds = useMemo(
    () => (isSmokeShowing(bench) ? closedDeadEnds(mold.hollow, holes) : []),
    [bench, mold, holes],
  );
  const smokyBlocks = new Set(closedEnds.flat());
  const rings = ringBlocks(mold, closedEnds);
  const rowOf = (block: BlockId) => positionOf(mold.hollow, block)[2];
  /** Where each dead end meets the cut, so it's marked inside the hollow too. */
  const ringsOnCut = closedEnds.flatMap((end, i) => {
    const onCut = end.filter((block) => rowOf(block) === cut);
    if (!onCut.length) return [];
    return [onCut.includes(rings[i]) ? rings[i] : onCut[Math.floor(onCut.length / 2)]];
  });

  const [pourX, , pourZ] = holes.pour ? positionOf(mold.hollow, holes.pour) : [0, 0, 0];
  const isShown = (block: BlockId) => rowOf(block) <= cut;
  const trapped = bench.phase === 'failed' ? (bench.result?.trappedAir ?? []) : [];
  const frosted =
    bench.phase === 'failed' ? (bench.result?.setShort ?? []) : bench.phase === 'planning' ? frostedBlocks(bench) : [];

  return (
    <group position={center}>
      <mesh geometry={parts.get('rough')} castShadow receiveShadow>
        <meshStandardMaterial vertexColors {...rough} color="#b4bfd6" normalScale={[1.7, 1.7]} />
      </mesh>
      {parts.has('sawn') && (
        <mesh geometry={parts.get('sawn')} castShadow receiveShadow>
          <meshStandardMaterial vertexColors {...sawn} color="#dbe6ff" normalScale={[1.1, 1.1]} roughness={0.75} />
        </mesh>
      )}
      {parts.has('hollow') && (
        <mesh geometry={parts.get('hollow')} receiveShadow>
          <meshStandardMaterial
            vertexColors
            normalMap={sawn.normalMap}
            normalScale={[0.45, 0.45]}
            color="#d08f60"
            roughness={0.95}
          />
        </mesh>
      )}
      {parts.has('stain') && (
        <mesh geometry={parts.get('stain')} receiveShadow>
          <meshStandardMaterial vertexColors {...sawn} color="#dba283" normalScale={[0.8, 0.8]} roughness={0.9} />
        </mesh>
      )}
      <Engraving engraved={mold.engraved} isShown={isEngravingShown} />

      {drillSpots.map((block) => {
        const [x, , z] = positionOf(mold.hollow, block);
        if (z > cut) return null;
        return (
          <group key={block} position={[x, top + TILE_LIFT, z]} {...tappable(block)}>
            <DrillTile
              engraved={checkDrill(mold, block) === 'engraved'}
              chosen={bench.cursor === block}
              smoky={smokyBlocks.has(block)}
            />
          </group>
        );
      })}
      {/* The hollow itself can be tapped too. These boxes catch the tap and are never drawn. */}
      {[...mold.hollow].map(([block, [x, y, z]]) =>
        z === cut ? (
          <mesh key={block} position={[x, y, z]} visible={false} {...tappable(block)}>
            <boxGeometry args={[1, 1, 0.9]} />
          </mesh>
        ) : null,
      )}
      {drilled.map((block) => {
        const [x, y, z] = positionOf(mold.hollow, block);
        const isPour = block === holes.pour;
        return (
          <group key={block} position={[x, 0, z]}>
            <Shaft from={y + 0.45} to={top} isPour={isPour} />
            <group position={[0, top, 0]} {...tappable(block)}>
              {isPour ? <Funnel /> : <VentPipe />}
            </group>
          </group>
        );
      })}

      {/* These show whichever row is cut, so no dead end stays hidden. */}
      {rings.map((block) => {
        const [x, , z] = positionOf(mold.hollow, block);
        return (
          <group key={block} position={[x, top + RING_LIFT, z]} {...tappable(block)}>
            <DeadEndRing />
          </group>
        );
      })}
      {ringsOnCut.map((block) => {
        const [x, y, z] = positionOf(mold.hollow, block);
        const isShared = frosted.includes(block);
        return (
          <group
            key={block}
            position={[x, y + (isShared ? SHARED.shift : 0.08), z + 0.35]}
            scale={isShared ? SHARED.scale : 1}
          >
            <DeadEndRing standing />
          </group>
        );
      })}
      <RisingMetal bench={bench} />
      <group position={[pourX, top + SPARK_LIFT, pourZ]}>
        <Sparks isPouring={bench.phase === 'pouring'} seconds={bench.result ? fillingSeconds(mold, bench.result) : 0} />
      </group>
      {trapped.filter(isShown).map((block) => (
        <group key={block} position={positionOf(mold.hollow, block)}>
          <Bubbles />
        </group>
      ))}
      {frosted.filter(isShown).map((block) => {
        const [x, y, z] = positionOf(mold.hollow, block);
        const isShared = ringsOnCut.includes(block);
        return (
          <group
            key={block}
            position={isShared ? [x, y - SHARED.shift, z + 0.35] : [x, y, z]}
            scale={isShared ? SHARED.scale : 1}
          >
            <FrostStar />
          </group>
        );
      })}
      {bench.smoke === 'rising' && bench.phase === 'planning' && !prefersReducedMotion() && <Smoke mold={mold} />}
    </group>
  );
}

function showCrosshair(on: boolean) {
  document.body.style.cursor = on ? 'crosshair' : '';
}

/** Marks a column on top of the stone. Engraved ones are hatched, so the shape says no as well as the color. */
function DrillTile({ engraved, chosen, smoky = false }: { engraved: boolean; chosen: boolean; smoky?: boolean }) {
  const color = chosen ? '#ffc37a' : engraved ? '#b9842a' : smoky ? '#6b4d3a' : '#a97f5c';
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshStandardMaterial
          color={color}
          emissive={chosen ? '#ff8a24' : '#000000'}
          emissiveIntensity={0.5}
          roughness={0.9}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      {engraved &&
        [-0.22, 0, 0.22].map((x) => (
          <mesh key={x} position={[x, 0.02, 0]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.07, 0.03, 0.75]} />
            <meshStandardMaterial color="#5a3b0c" />
          </mesh>
        ))}
    </>
  );
}

/**
 * One of each part that can appear during play, drawn too small to see. The graphics card prepares a surface the
 * first time it's drawn, which would otherwise pause the game at the first hole.
 */
export function SpareParts() {
  return (
    <group scale={0.0001}>
      <DrillTile engraved chosen={false} />
      <Shaft from={0} to={1} isPour />
      <Funnel />
      <VentPipe />
      <DeadEndRing />
      <Bubbles />
      <FrostStar />
      <Puff />
      <SpareMetal />
    </group>
  );
}

function Shaft({ from, to, isPour }: { from: number; to: number; isPour: boolean }) {
  const radius = isPour ? 0.3 : 0.15;
  return (
    <mesh position={[0, (from + to) / 2, 0]}>
      <cylinderGeometry args={[radius, radius, to - from, 18]} />
      <meshStandardMaterial
        color={isPour ? '#ff9a3d' : '#a8d8d0'}
        emissive={isPour ? '#ff6a00' : '#3f8c86'}
        emissiveIntensity={0.5}
        roughness={0.6}
      />
    </mesh>
  );
}

function Funnel() {
  return (
    <mesh position={[0, 0.3, 0]}>
      <cylinderGeometry args={[0.52, 0.3, 0.6, 20, 1, true]} />
      <meshStandardMaterial color="#4b4a4d" metalness={0.9} roughness={0.42} side={THREE.DoubleSide} />
    </mesh>
  );
}

function VentPipe() {
  return (
    <>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.9, 16, 1, true]} />
        <meshStandardMaterial color="#6fc4b2" metalness={0.85} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.19, 0.05, 10, 20]} />
        <meshStandardMaterial color="#a4e6d6" metalness={0.85} roughness={0.28} />
      </mesh>
    </>
  );
}
