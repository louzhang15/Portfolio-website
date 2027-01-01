"use client";

import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, OrbitControls, useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { groupOf, type CadModel } from "./cadModels";

type Part = { mesh: THREE.Mesh; home: THREE.Vector3; dir: THREE.Vector3; group: string | null; base: THREE.Color };

const ACCENT = new THREE.Color("#d4842f");

// outside the component: three objects are mutable by design, the React compiler's immutability rule does not apply
function applyState(parts: Part[], explode: number, active: string | null) {
  for (const p of parts) {
    p.mesh.position.copy(p.home).addScaledVector(p.dir, explode * 0.9);
    const mat = p.mesh.material as THREE.MeshStandardMaterial;
    const on = !active || p.group === active;
    mat.color.copy(p.base);
    if (active && on) mat.color.lerp(ACCENT, 0.35);
    mat.transparent = !on;
    mat.opacity = on ? 1 : 0.14;
    mat.depthWrite = on;
    mat.needsUpdate = true;
  }
}

function frameCamera(camera: THREE.Camera, controls: OrbitControlsImpl | null, size: number) {
  // a square phone frame shows the model smaller than the wide desktop frame, so the camera comes closer
  const near = camera instanceof THREE.PerspectiveCamera && camera.aspect < 1.2 ? 0.8 : 1;
  camera.position.set(size * 1.2 * near, size * 0.8 * near, size * 1.45 * near);
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.near = size / 100;
    camera.far = size * 20;
    camera.updateProjectionMatrix();
  }
  controls?.target.set(0, 0, 0);
  controls?.update();
}

function Model({
  model,
  url,
  onReady,
  explode,
  active,
  onHover,
  onPick,
}: {
  model: CadModel;
  url: string;
  onReady: () => void;
  explode: number;
  active: string | null;
  onHover: (group: string | null) => void;
  onPick: (group: string | null) => void;
}) {
  const { scene } = useGLTF(url, false, false);
  const invalidate = useThree((s) => s.invalidate);

  // one clone per mount, own materials so highlighting one part never tints a shared material
  const { root, parts, size, floor } = useMemo(() => {
    const root = scene.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    const dims = box.getSize(new THREE.Vector3());
    const size = dims.length();
    const floor = -dims.y / 2 - 0.002;
    root.position.sub(center);
    root.updateMatrixWorld(true);
    const parts: Part[] = [];
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const src = o.material as THREE.MeshStandardMaterial;
      const mat = new THREE.MeshStandardMaterial({ color: src.color, roughness: 0.55, metalness: 0.08 });
      o.material = mat;
      const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
      parts.push({ mesh: o, home: o.position.clone(), dir: c.clone(), group: groupOf(model, o.name), base: mat.color.clone() });
    });
    return { root, parts, size, floor };
  }, [scene, model]);

  useEffect(() => {
    applyState(parts, explode, active);
    invalidate();
  }, [parts, explode, active, invalidate]);

  // the loading cover lifts one frame after the parts are in the scene
  useEffect(() => {
    const id = requestAnimationFrame(onReady);
    return () => cancelAnimationFrame(id);
  }, [root, onReady]);

  const groupAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => groupOf(model, e.object.name);

  return (
    <group>
      <primitive
        object={root}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover(groupAt(e));
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onPick(groupAt(e));
        }}
      />
      <ContactShadows position={[0, floor, 0]} scale={size * 2.2} blur={2.4} opacity={0.35} far={size} frames={1} />
    </group>
  );
}

function Rig({ size, resetKey }: { size: number; resetKey: number }) {
  const get = useThree((s) => s.get);
  const controls = useRef<OrbitControlsImpl>(null);
  useEffect(() => {
    const { camera, invalidate } = get();
    frameCamera(camera, controls.current, size);
    invalidate();
  }, [get, size, resetKey]);
  return <OrbitControls ref={controls} makeDefault enableDamping={false} minDistance={size * 0.4} maxDistance={size * 4} />;
}

export default function CadScene({
  model,
  url,
  onReady,
  explode,
  active,
  resetKey,
  onHover,
  onPick,
}: {
  model: CadModel;
  /** the downloaded file; see loadModel */
  url: string;
  onReady: () => void;
  explode: number;
  active: string | null;
  resetKey: number;
  onHover: (group: string | null) => void;
  onPick: (group: string | null) => void;
}) {
  // set per model, so the camera frames it before the file finishes loading
  const size = model.size;
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ fov: 32 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onPointerMissed={() => onPick(null)}
      className="touch-none"
    >
      <color attach="background" args={["#f5f5f7"]} />
      <hemisphereLight args={["#ffffff", "#b9b4aa", 1.3]} />
      <directionalLight position={[3, 5, 4]} intensity={1.7} />
      <directionalLight position={[-4, 2, -3]} intensity={0.7} />
      <Model model={model} url={url} onReady={onReady} explode={explode} active={active} onHover={onHover} onPick={onPick} />
      <Rig size={size} resetKey={resetKey} />
    </Canvas>
  );
}
