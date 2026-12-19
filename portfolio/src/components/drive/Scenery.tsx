"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ROAD_WIDTH, type Circle, type Prop, type Segment } from "./worldLayout";
import { car } from "./driveStore";
import { RESTORE_SECONDS, stepSceneryFall } from "./knockback";
import { PALETTE } from "./palette";

/** ground disc + every road and plaza merged into one mesh */
export function Ground({ segments, plazas }: { segments: Segment[]; plazas: Circle[] }) {
  const roads = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (const s of segments) {
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az);
      const g = new THREE.PlaneGeometry(ROAD_WIDTH, len);
      g.rotateX(-Math.PI / 2);
      g.rotateY(Math.atan2(s.bx - s.ax, s.bz - s.az));
      g.translate((s.ax + s.bx) / 2, 0, (s.az + s.bz) / 2);
      parts.push(g);
    }
    for (const p of plazas) {
      const g = new THREE.CircleGeometry(p.r, 40);
      g.rotateX(-Math.PI / 2);
      g.translate(p.x, 0, p.z);
      parts.push(g);
    }
    const merged = mergeGeometries(parts.map((g) => g.toNonIndexed()));
    parts.forEach((g) => g.dispose());
    return merged;
  }, [segments, plazas]);

  useEffect(() => () => {
    roads?.dispose();
  }, [roads]);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[150, 64]} />
        <meshLambertMaterial color={PALETTE.ground} />
      </mesh>
      <mesh geometry={roads} position-y={0.012} receiveShadow>
        <meshLambertMaterial color={PALETTE.road} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
    </group>
  );
}

const tmp = new THREE.Object3D();
const color = new THREE.Color();

function useInstances(
  ref: React.RefObject<THREE.InstancedMesh | null>,
  props: Prop[],
  place: (p: Prop, o: THREE.Object3D) => void,
  tint?: (p: Prop, c: THREE.Color) => void,
) {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    props.forEach((p, i) => {
      tmp.position.set(0, 0, 0);
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(1, 1, 1);
      place(p, tmp);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
      if (tint) {
        tint(p, color);
        mesh.setColorAt(i, color);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [ref, props, place, tint]);
}

const placeTrunk = (p: Prop, o: THREE.Object3D) => {
  o.position.set(p.x, 0.55 * p.s, p.z);
  o.scale.setScalar(p.s);
};
const placeCrown = (p: Prop, o: THREE.Object3D) => {
  o.position.set(p.x, 1.95 * p.s, p.z);
  o.rotation.set(0, p.rot, 0);
  o.scale.set(p.s, p.s * 1.35, p.s);
};
const tintCrown = (p: Prop, c: THREE.Color) => {
  c.set(PALETTE.foliage[Math.floor(p.tint * PALETTE.foliage.length) % PALETTE.foliage.length]);
};
const placeRock = (p: Prop, o: THREE.Object3D) => {
  o.position.set(p.x, 0.25 * p.s, p.z);
  o.rotation.set(p.tint * 2, p.rot, p.tint);
  o.scale.set(p.s * 1.2, p.s * 0.7, p.s);
};
const tintRock = (p: Prop, c: THREE.Color) => {
  c.set(PALETTE.rock).offsetHSL(0, 0, (p.tint - 0.5) * 0.08);
};

const tiltAxis = new THREE.Vector3();
const tilt = new THREE.Quaternion();

function setPropMatrix(mesh: THREE.InstancedMesh, i: number, p: Prop, angle: number, place: (p: Prop, o: THREE.Object3D) => void) {
  tmp.rotation.set(0, 0, 0);
  place(p, tmp);
  if (p.fall && angle > 0) {
    const { x, z } = p.fall;
    const sin = Math.sin(angle);
    const offset = place === placeRock ? p.s * 1.1 : tmp.position.y;
    tmp.position.x += x * sin * offset;
    tmp.position.z += z * sin * offset;
    if (place === placeCrown) tmp.position.y = Math.max(tmp.position.y * Math.cos(angle), p.s * 0.8);
    if (place === placeTrunk) tmp.position.y *= Math.cos(angle);
    tmp.quaternion.premultiply(tilt.setFromAxisAngle(tiltAxis.set(z, 0, -x), angle));
  }
  tmp.updateMatrix();
  mesh.setMatrixAt(i, tmp.matrix);
}

/** Trees and rocks share three instanced meshes. Only props hit by the car update. */
export function Props({ trees, rocks }: { trees: Prop[]; rocks: Prop[] }) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const stones = useRef<THREE.InstancedMesh>(null);
  useInstances(trunks, trees, placeTrunk);
  useInstances(crowns, trees, placeCrown, tintCrown);
  useInstances(stones, rocks, placeRock, tintRock);

  useFrame((_, delta) => {
    const trunkMesh = trunks.current;
    const crownMesh = crowns.current;
    const rockMesh = stones.current;
    if (!trunkMesh || !crownMesh || !rockMesh) return;

    let treesMoved = false;
    for (let i = 0; i < trees.length; i++) {
      const tree = trees[i];
      if (!tree.fall) continue;
      const moving = tree.fall.elapsed < RESTORE_SECONDS;
      const angle = stepSceneryFall(tree, delta, car.x, car.z);
      if (!moving) continue;
      setPropMatrix(trunkMesh, i, tree, angle, placeTrunk);
      setPropMatrix(crownMesh, i, tree, angle, placeCrown);
      treesMoved = true;
    }
    if (treesMoved) {
      trunkMesh.instanceMatrix.needsUpdate = true;
      crownMesh.instanceMatrix.needsUpdate = true;
    }

    let rocksMoved = false;
    for (let i = 0; i < rocks.length; i++) {
      const rock = rocks[i];
      if (!rock.fall) continue;
      const moving = rock.fall.elapsed < RESTORE_SECONDS;
      const angle = stepSceneryFall(rock, delta, car.x, car.z);
      if (!moving) continue;
      setPropMatrix(rockMesh, i, rock, angle, placeRock);
      rocksMoved = true;
    }
    if (rocksMoved) rockMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, trees.length]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 1.1, 5]} />
        <meshLambertMaterial color={PALETTE.trunk} flatShading />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, trees.length]} castShadow>
        <icosahedronGeometry args={[1.05, 0]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
      <instancedMesh ref={stones} args={[undefined, undefined, rocks.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
    </group>
  );
}
