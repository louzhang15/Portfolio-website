"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Stop } from "./driveData";
import { car, driveStore, input } from "./driveStore";
import { PALETTE } from "./palette";

/** written by the simulation each frame, read here for the cosmetic motion */
export const carFx = { accel: 0, lateral: 0, steer: 0, impact: 0 };

const WHEELS: [number, number, boolean][] = [
  [-0.7, -0.78, true],
  [0.7, -0.78, true],
  [-0.7, 0.8, false],
  [0.7, 0.8, false],
];
const PUFFS = 28;
const SKIDS = 96;
const tmp = new THREE.Object3D();
const tmpCol = new THREE.Color();

/** low-poly car with suspension springs, skidmarks, boost flames, headlights, horn ring, and 3D compass arrow */
export default function Car({ stops }: { stops: Stop[] }) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const spins = useRef<(THREE.Mesh | null)[]>([]);
  const dust = useRef<THREE.InstancedMesh>(null);
  const skids = useRef<THREE.InstancedMesh>(null);
  const flames = useRef<(THREE.Mesh | null)[]>([]);
  const tailMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const beamMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const hornRing = useRef<THREE.Mesh>(null);
  const hornMat = useRef<THREE.MeshBasicMaterial>(null);
  const compass = useRef<THREE.Group>(null);
  const compassMat = useRef<THREE.MeshBasicMaterial>(null);

  // Soft tapered headlight cone texture (zero external assets)
  const beamTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 64, 0, 0);
      grad.addColorStop(0, "rgba(255, 241, 196, 0.92)");
      grad.addColorStop(0.55, "rgba(255, 241, 196, 0.36)");
      grad.addColorStop(1, "rgba(255, 241, 196, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(22, 64);
      ctx.lineTo(42, 64);
      ctx.lineTo(64, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => () => {
    beamTex.dispose();
  }, [beamTex]);

  const motion = useRef({
    pitch: 0,
    roll: 0,
    pv: 0,
    rv: 0,
    bounce: 0,
    bv: 0,
    spin: 0,
    puff: 0,
    next: 0,
    skid: 0,
    nextSkid: 0,
    beamOpacity: 0,
  });
  const puffs = useRef(Array.from({ length: PUFFS }, () => ({ x: 0, y: -10, z: 0, life: 0, max: 1, s: 0 })));
  const skidMarks = useRef(Array.from({ length: SKIDS }, () => ({ x: 0, z: 0, heading: 0, life: 0, max: 4.5 })));

  useLayoutEffect(() => {
    tmp.scale.setScalar(0);
    tmp.updateMatrix();
    const d = dust.current;
    if (d) {
      for (let i = 0; i < PUFFS; i++) d.setMatrixAt(i, tmp.matrix);
      d.instanceMatrix.needsUpdate = true;
    }
    const sk = skids.current;
    if (sk) {
      for (let i = 0; i < SKIDS; i++) sk.setMatrixAt(i, tmp.matrix);
      sk.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const g = root.current;
    const b = body.current;
    if (!g || !b) return;
    g.position.set(car.x, car.y, car.z);
    g.rotation.y = car.heading;

    // Ground contact shadow stays anchored to y=0.03 and shrinks slightly during jumps
    const sh = shadow.current;
    if (sh) {
      sh.position.y = 0.03 - car.y;
      const shScale = Math.max(0.55, 1 - car.y * 0.12);
      sh.scale.setScalar(shScale);
    }

    // springs: target from acceleration, critically-ish damped + slight nose lift when jumping
    const m = motion.current;
    const airPitch = car.airborne ? THREE.MathUtils.clamp(car.vy * 0.025, -0.14, 0.2) : 0;
    const tp = THREE.MathUtils.clamp(carFx.accel * 0.0045 + airPitch, -0.16, 0.2);
    const tr = THREE.MathUtils.clamp(-carFx.lateral * 0.0028, -0.09, 0.09);
    m.pv += ((tp - m.pitch) * 120 - m.pv * 14) * dt;
    m.rv += ((tr - m.roll) * 120 - m.rv * 14) * dt;
    m.pitch += m.pv * dt;
    m.roll += m.rv * dt;
    if (carFx.impact > 0.05) m.bv += carFx.impact * 3.5;
    m.bv += (-m.bounce * 160 - m.bv * 12) * dt;
    m.bounce += m.bv * dt;
    b.rotation.set(m.pitch, 0, m.roll);
    b.position.y = m.bounce * 0.12;

    m.spin += (car.speed / 0.36) * dt;
    for (let i = 0; i < 4; i++) {
      const w = wheels.current[i];
      if (w && WHEELS[i][2]) w.rotation.y = carFx.steer * 0.42;
      const s = spins.current[i];
      if (s) s.rotation.x = -m.spin;
    }

    // Exhaust boost flames
    const flicker = 0.85 + Math.sin(clock.elapsedTime * 48) * 0.2;
    const flameLen = car.boosting ? (0.8 + car.boostHeat * 0.7) * flicker : 0;
    for (let i = 0; i < 2; i++) {
      const fl = flames.current[i];
      if (!fl) continue;
      fl.visible = flameLen > 0.05;
      fl.scale.set(0.8 + car.boostHeat * 0.25, flameLen, 0.8 + car.boostHeat * 0.25);
    }

    // Reactive brake lights
    const brakeColor = car.braking ? "#ff3b2f" : "#9c221b";
    for (let i = 0; i < 2; i++) {
      const tm = tailMats.current[i];
      if (tm) tm.color.set(brakeColor);
    }

    // Atmosphere-reactive headlight beams
    const atm = driveStore.getAtmosphere();
    const beamTarget = atm === "dusk" ? 0.42 : atm === "golden" ? 0.18 : 0;
    m.beamOpacity += (beamTarget - m.beamOpacity) * (1 - Math.exp(-4 * dt));
    for (let i = 0; i < 2; i++) {
      const bm = beamMats.current[i];
      if (!bm) continue;
      bm.opacity = m.beamOpacity;
      bm.visible = m.beamOpacity > 0.008;
    }

    // Horn pulse ring expanding from the car
    const hr = hornRing.current;
    const hm = hornMat.current;
    if (hr && hm) {
      const hp = car.hornPulse;
      hr.visible = hp > 0.02;
      if (hp > 0.02) {
        const prog = 1 - hp;
        const s = 1 + prog * 3.8;
        hr.scale.setScalar(s);
        hr.position.y = 0.12 - car.y;
        hm.opacity = hp * 0.65;
      }
    }

    // 3D Waypoint Compass Arrow orbiting car -> nearest unvisited (or pinned) stop
    const cp = compass.current;
    const cm = compassMat.current;
    if (cp && cm) {
      const mode = driveStore.getCompassMode();
      let target: Stop | null = null;
      if (mode !== "off") {
        if (mode === "auto") {
          const visited = driveStore.getVisited();
          let bestD = Infinity;
          for (const s of stops) {
            if (visited.has(s.id)) continue;
            const d = Math.hypot(s.x - car.x, s.z - car.z);
            if (d < bestD) {
              bestD = d;
              target = s;
            }
          }
        } else {
          target = stops.find((s) => s.id === mode) ?? null;
        }
      }
      if (target) {
        const dx = target.x - car.x;
        const dz = target.z - car.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 8.5) {
          const angle = Math.atan2(dx, dz);
          const orbit = 2.45 + Math.sin(clock.elapsedTime * 3.2) * 0.08;
          cp.visible = true;
          cp.position.set(car.x + Math.sin(angle) * orbit, 0.22, car.z + Math.cos(angle) * orbit);
          cp.rotation.y = angle;
          cm.color.copy(tmpCol.set(target.accent));
        } else {
          cp.visible = false;
        }
      } else {
        cp.visible = false;
      }
    }

    // dust: from the rear wheels when drifting or launching hard
    const fx = -Math.sin(car.heading);
    const fz = -Math.cos(car.heading);
    const latSpeed = Math.abs(car.vx * -fz + car.vz * fx);
    const d = dust.current;
    if (d) {
      const emit =
        !car.airborne &&
        ((input.handbrake && Math.abs(car.speed) > 4) || latSpeed > 3.5 || (carFx.accel > 18 && car.speed < 10) || carFx.impact > 0.25);
      m.next -= dt;
      if (emit && m.next <= 0) {
        m.next = 0.035;
        const p = puffs.current[m.puff];
        m.puff = (m.puff + 1) % PUFFS;
        const side = Math.random() < 0.5 ? -0.7 : 0.7;
        p.x = car.x - fx * 1.0 + -fz * side;
        p.z = car.z - fz * 1.0 + fx * side;
        p.y = 0.25;
        p.life = 0;
        p.max = 0.55 + Math.random() * 0.35;
        p.s = 0.35 + Math.random() * 0.25;
      }
      for (let i = 0; i < PUFFS; i++) {
        const p = puffs.current[i];
        if (p.life >= p.max) continue;
        p.life += dt;
        const t = p.life / p.max;
        p.y += dt * 0.9;
        tmp.position.set(p.x, p.y, p.z);
        tmp.rotation.set(0, 0, 0);
        tmp.scale.setScalar(t >= 1 ? 0 : p.s * (0.6 + t * 1.6) * (1 - t * t));
        tmp.updateMatrix();
        d.setMatrixAt(i, tmp.matrix);
      }
      d.instanceMatrix.needsUpdate = true;
    }

    // instanced fading tire skidmarks when drifting
    const sk = skids.current;
    if (sk) {
      m.nextSkid -= dt;
      if (car.drifting && !car.airborne && m.nextSkid <= 0) {
        m.nextSkid = 0.03;
        for (const side of [-0.7, 0.7]) {
          const s = skidMarks.current[m.skid];
          m.skid = (m.skid + 1) % SKIDS;
          s.x = car.x - fx * 0.8 + -fz * side;
          s.z = car.z - fz * 0.8 + fx * side;
          s.heading = car.heading;
          s.life = 0.001;
          s.max = 4.2;
        }
      }
      let dirty = false;
      for (let i = 0; i < SKIDS; i++) {
        const s = skidMarks.current[i];
        if (s.life <= 0) continue;
        dirty = true;
        s.life += dt;
        if (s.life >= s.max) {
          s.life = 0;
          tmp.scale.setScalar(0);
        } else {
          const fade = Math.max(0, 1 - s.life / s.max);
          tmp.position.set(s.x, 0.035, s.z);
          tmp.rotation.set(-Math.PI / 2, 0, s.heading);
          tmp.scale.set(0.24 * (0.65 + fade * 0.35), 0.7, 1);
        }
        tmp.updateMatrix();
        sk.setMatrixAt(i, tmp.matrix);
      }
      if (dirty) sk.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={root}>
        {/* soft contact shadow anchored beneath the car */}
        <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.03}>
          <planeGeometry args={[1.9, 2.9]} />
          <meshBasicMaterial color="#000" transparent opacity={0.14} depthWrite={false} />
        </mesh>

        {/* Twin symmetric ground-projected headlight cones (fade in smoothly at Golden Hour / Dusk) */}
        {[-0.42, 0.42].map((hx, idx) => (
          <mesh key={hx} position={[hx, 0.05, -3.8]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[1.55, 5.4]} />
            <meshBasicMaterial
              ref={(bm) => {
                beamMats.current[idx] = bm;
              }}
              map={beamTex}
              transparent
              opacity={0}
              depthWrite={false}
              visible={false}
            />
          </mesh>
        ))}

        {/* Horn pulse ring */}
        <mesh ref={hornRing} rotation-x={-Math.PI / 2} position-y={0.12} visible={false}>
          <ringGeometry args={[0.92, 1.05, 32]} />
          <meshBasicMaterial ref={hornMat} color={PALETTE.car} transparent opacity={0} depthWrite={false} />
        </mesh>

        <group ref={body}>
          <mesh position-y={0.62} castShadow>
            <boxGeometry args={[1.3, 0.46, 2.3]} />
            <meshLambertMaterial color={PALETTE.car} />
          </mesh>
          <mesh position={[0, 1.06, 0.18]} castShadow>
            <boxGeometry args={[1.08, 0.44, 1.12]} />
            <meshLambertMaterial color={PALETTE.glass} />
          </mesh>
          <mesh position={[0, 1.3, 0.18]} castShadow>
            <boxGeometry args={[1.12, 0.06, 1.0]} />
            <meshLambertMaterial color={PALETTE.car} />
          </mesh>
          <mesh position={[0, 0.48, -1.17]}>
            <boxGeometry args={[1.34, 0.2, 0.08]} />
            <meshLambertMaterial color={PALETTE.carDark} />
          </mesh>
          <mesh position={[0, 0.48, 1.17]}>
            <boxGeometry args={[1.34, 0.2, 0.08]} />
            <meshLambertMaterial color={PALETTE.carDark} />
          </mesh>
          {/* Headlights */}
          {[-0.42, 0.42].map((x) => (
            <mesh key={x} position={[x, 0.7, -1.16]}>
              <boxGeometry args={[0.26, 0.12, 0.04]} />
              <meshBasicMaterial color="#fff7d6" />
            </mesh>
          ))}
          {/* Reactive brake / tail lights */}
          {[-0.45, 0.45].map((x, idx) => (
            <mesh key={x} position={[x, 0.72, 1.16]}>
              <boxGeometry args={[0.28, 0.1, 0.04]} />
              <meshBasicMaterial
                ref={(m) => {
                  tailMats.current[idx] = m;
                }}
                color="#9c221b"
              />
            </mesh>
          ))}
          {/* Rear boost exhaust flames */}
          {[-0.36, 0.36].map((x, idx) => (
            <mesh
              key={x}
              ref={(m) => {
                flames.current[idx] = m;
              }}
              position={[x, 0.46, 1.48]}
              rotation-x={Math.PI / 2}
              visible={false}
            >
              <coneGeometry args={[0.14, 0.85, 6]} />
              <meshBasicMaterial color="#ff9d2e" toneMapped={false} />
            </mesh>
          ))}
        </group>
        {WHEELS.map(([x, z], i) => (
          <group
            key={i}
            position={[x, 0.36, z]}
            ref={(w) => {
              wheels.current[i] = w;
            }}
          >
            <mesh
              rotation-z={Math.PI / 2}
              castShadow
              ref={(s) => {
                spins.current[i] = s;
              }}
            >
              <cylinderGeometry args={[0.36, 0.36, 0.3, 10]} />
              <meshLambertMaterial color={PALETTE.carDark} flatShading />
            </mesh>
          </group>
        ))}
      </group>

      {/* Orbiting 3D Waypoint Compass Arrow */}
      <group ref={compass} visible={false}>
        <mesh rotation-x={Math.PI / 2}>
          <coneGeometry args={[0.34, 0.78, 4]} />
          <meshBasicMaterial ref={compassMat} color={PALETTE.car} toneMapped={false} />
        </mesh>
      </group>

      <instancedMesh ref={skids} args={[undefined, undefined, SKIDS]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#2b302e" transparent opacity={0.28} depthWrite={false} polygonOffset polygonOffsetFactor={-4} />
      </instancedMesh>
      <instancedMesh ref={dust} args={[undefined, undefined, PUFFS]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color="#efeadf" flatShading />
      </instancedMesh>
    </>
  );
}
