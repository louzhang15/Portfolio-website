"use client";
/* eslint-disable react-hooks/immutability -- the rig group is posed
   per frame inside useFrame, the react-three-fiber way to animate without re-rendering. */

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  DeviceView,
  FitCamera,
  Layer3D,
  Studio,
  canvasTexture,
  roundedPlane,
  roundedRect,
  slab,
  useMaterials,
  useLayeredScreen,
  type DeviceMotion,
} from "./core";
import { drawCellLabel, drawWatch } from "./screens";

const W = 0.4;
const H = 0.48;
const R = 0.1;
const GAP = 0.13;
const N = 7;

const zAt = (i: number) => (i - (N - 1) / 2) * 0.012;

type WatchProps = { m: DeviceMotion; notif: MotionValue<number>; hero: MotionValue<number> };

/** Where the watch sits in the full-bleed hero: right of the copy, or between the nav and the copy on phones (.hero-region in prototype.css). */
const heroRegion = (width: number, height: number) =>
  width < 768 ? { x: 0, y: 56 / height, w: 1, h: Math.max(0.28, 1 - 480 / height) } : { x: 0.46, y: 0.02, w: 0.54, h: 0.98 };

const STRAP = 0.62;
/** One half of the band: a rounded strip that narrows away from the case and curves back around the wrist. */
function strapGeometry() {
  const g = new THREE.ExtrudeGeometry(roundedRect(0.3, 0.035, 0.016), { depth: STRAP, steps: 40, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); // extrude along +y, from the case outwards
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / STRAP;
    pos.setX(i, pos.getX(i) * (1 - 0.14 * t));
    pos.setZ(i, pos.getZ(i) - 0.3 * t * t);
  }
  g.computeVertexNormals();
  return g;
}

function WatchModel({ rig, m, notif, hero }: WatchProps & { rig: RefObject<THREE.Group | null> }) {
  const mat = useMaterials();
  const geo = useMemo(
    () => ({
      case: slab(W, H, R, 0.1, [{ w: W - 0.04, h: H - 0.04, r: R - 0.02 }], 0.014),
      back: slab(W - 0.02, H - 0.02, R - 0.01, 0.014),
      screen: roundedPlane(W - 0.05, H - 0.05, R - 0.025),
      bezel: slab(W - 0.03, H - 0.03, R - 0.015, 0.006),
      glass: slab(W - 0.005, H - 0.005, R - 0.003, 0.008, [], 0.004),
      strap: strapGeometry(),
    }),
    []
  );
  const cellLabel = useMemo(() => canvasTexture(256, 256, (ctx) => drawCellLabel(ctx, ["Li-ion"])).tex, []);
  // two fixed states (face, notification) crossfaded on the GPU: no redraws while the page scrolls
  const screens = useLayeredScreen(
    360,
    440,
    [
      // the face dims away before the card gets opaque, so they never print over each other
      { draw: (ctx) => drawWatch(ctx, 0), opacity: () => 1, tint: () => Math.max(0, 1 - notif.get() / 0.15) },
      { draw: (ctx) => drawWatch(ctx, 1), opacity: () => notif.get(), slide: () => -(1 - notif.get()) * 24 },
    ],
    3 // shown ~450px wide in the hero: supersample for 2-3x screens
  );

  useFrame((state) => {
    const g = rig.current;
    if (!g) return;
    const t = m.tilt.get();
    g.rotation.set(-t * 1.0 + 0.02, -0.12 * (1 - t), t * 0.66);
    g.scale.setScalar((1 - t * 0.44) * hero.get());
    g.position.y = Math.sin(state.clock.elapsedTime * 1.05) * 0.006;
  });

  const L = { m, total: N, gap: GAP };

  return (
    <group ref={rig}>
      <Layer3D {...L} index={0}>
        <group position-z={zAt(0) - 0.01}>
          {[1, -1].map((dir) => (
            <mesh key={dir} geometry={geo.strap} position={[0, dir * (H / 2 - 0.02), 0]} rotation-z={dir === 1 ? 0 : Math.PI} material={mat.rubber} />
          ))}
        </group>
      </Layer3D>

      <Layer3D {...L} index={1}>
        <group position-z={zAt(1)}>
          <mesh geometry={geo.back} material={mat.ink} />
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} material={mat.led} position={[Math.cos((k * Math.PI) / 2) * 0.06, Math.sin((k * Math.PI) / 2) * 0.06, 0.009]}>
              <sphereGeometry args={[0.012, 16, 16]} />
            </mesh>
          ))}
        </group>
      </Layer3D>

      <Layer3D {...L} index={2}>
        <group position-z={zAt(2)}>
          <RoundedBox args={[0.28, 0.34, 0.016]} radius={0.04} smoothness={4} material={mat.cell} />
          <mesh position-z={0.0085}>
            <planeGeometry args={[0.2, 0.2]} />
            <meshStandardMaterial map={cellLabel} roughness={0.6} />
          </mesh>
        </group>
      </Layer3D>

      <Layer3D {...L} index={3} drift={[-0.03, 0]}>
        <group position-z={zAt(3)}>
          <RoundedBox args={[0.3, 0.36, 0.01]} radius={0.06} smoothness={4} material={mat.pcb} />
          <mesh material={mat.chip} position-z={0.009}>
            <boxGeometry args={[0.12, 0.12, 0.01]} />
          </mesh>
          {Array.from({ length: 8 }, (_, k) => (
            <mesh key={k} material={mat.gold} position={[-0.09 + k * 0.026, -0.14, 0.007]}>
              <boxGeometry args={[0.01, 0.022, 0.003]} />
            </mesh>
          ))}
          <mesh material={mat.kapton} position={[0.16, 0.1, 0.004]} rotation-z={0.5}>
            <boxGeometry args={[0.12, 0.035, 0.004]} />
          </mesh>
        </group>
      </Layer3D>

      <Layer3D {...L} index={4}>
        <group position-z={zAt(4)}>
          <mesh geometry={geo.case} material={mat.alu} />
          {/* digital crown + side button */}
          <mesh material={mat.alu} position={[W / 2 + 0.018, 0.07, 0]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.034, 0.034, 0.04, 36]} />
          </mesh>
          <mesh material={mat.aluDark} position={[W / 2 + 0.008, -0.08, 0]}>
            <boxGeometry args={[0.016, 0.1, 0.03]} />
          </mesh>
        </group>
      </Layer3D>

      <Layer3D {...L} index={5}>
        <group position-z={zAt(5) + 0.03}>
          <mesh geometry={geo.bezel} material={mat.ink} />
          <mesh geometry={geo.screen} position-z={0.0035} material={screens[0]} />
          <mesh geometry={geo.screen} position-z={0.004} material={screens[1]} renderOrder={1} />
        </group>
      </Layer3D>

      <Layer3D {...L} index={6}>
        {/* drawn after the screen layers (renderOrder 0-1) so its sheen stays on top */}
        <mesh geometry={geo.glass} material={mat.glass} position-z={zAt(6) + 0.04} renderOrder={10} />
      </Layer3D>
    </group>
  );
}

export default function Watch3D(props: WatchProps) {
  const rig = useRef<THREE.Group>(null);
  return (
    <DeviceView
      label="3D watch showing Louis Zhang's name and the time, which comes apart into its layers as you scroll"
    >
      {/* framed by the case: the band runs off the top of the frame and under the glass shelf */}
      <FitCamera w={0.56} h={0.6} fill={0.88} region={heroRegion} />
      <Studio />
      <WatchModel {...props} rig={rig} />
    </DeviceView>
  );
}
