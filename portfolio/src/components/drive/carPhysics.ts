/**
 * Arcade car model: speed along the heading, lateral grip that bleeds sideways velocity
 * (lower grip = drift), yaw rate scaled by speed. Collisions are circle vs circle.
 * Everything is frame-rate independent (exponential damping), so 30, 60 and 120 Hz feel the same.
 */
import { car, driveFxBus, input, SCREEN_RIGHT, SCREEN_UP, SPAWN, WORLD_RADIUS } from "./driveStore";
import { RAMPS } from "./extrasLayout";
import type { Circle } from "./worldLayout";

export const CAR_RADIUS = 1.05;

const ACCEL = 24;
const BRAKE = 46;
const REVERSE_MAX = 9;
const TOP_SPEED = 19;
const BOOST_SPEED = 28;
const TURN_RATE = 2.7;
const STICK_MIN_TURN_FACTOR = 0.9;
/** stick input below this share of the knob's travel is ignored (resting thumb jitter) */
const STICK_DEADZONE = 0.08;
/** share of travel past the dead zone that already means full throttle */
const STICK_FULL = 0.6;
/** a stick turns quicker than the keys: it asks for a heading, and lag there reads as an unresponsive car */
const STICK_TURN_BOOST = 1.3;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** controls resolved for this frame (keyboard or stick) */
function resolveControls() {
  if (input.stickActive) {
    const raw = Math.min(1, Math.hypot(input.stickX, input.stickY));
    if (raw < STICK_DEADZONE) return { throttle: 0, steer: 0 };
    // full speed from about two-thirds of the knob's travel, so a thumb never has to stretch to the rim
    const mag = Math.min(1, (raw - STICK_DEADZONE) / STICK_FULL);
    // the stick points where the car should go, in screen space
    const wx = SCREEN_RIGHT.x * input.stickX + SCREEN_UP.x * input.stickY;
    const wz = SCREEN_RIGHT.z * input.stickX + SCREEN_UP.z * input.stickY;
    const target = Math.atan2(-wx, -wz);
    const diff = wrap(target - car.heading);
    // the direction is the intent: steer hard toward it however far the knob is pushed
    const steer = Math.max(-1, Math.min(1, diff * 3));
    // Turn toward the stick before accelerating, especially after a head-on hit, but start pulling away early.
    const throttle = mag * Math.max(0, Math.min(1, Math.cos(diff) * 1.4 + 0.2));
    return { throttle, steer };
  }
  return { throttle: input.throttle, steer: input.steer };
}

export type StepResult = {
  /** strongest collision this frame, 0..1, for camera shake and body bounce */
  impact: number;
  /** longitudinal and lateral acceleration, for body pitch and roll */
  accel: number;
  lateral: number;
  steer: number;
};

export function resetCar() {
  car.x = SPAWN.x;
  car.z = SPAWN.z;
  car.y = 0;
  car.heading = SPAWN.heading;
  car.vx = 0;
  car.vz = 0;
  car.vy = 0;
  car.speed = 0;
  car.airborne = false;
  car.drifting = false;
  car.braking = false;
  car.boosting = false;
  car.boostHeat = 0;
  car.rampBoost = 0;
  car.hornPulse = 0;
}

const rampCooldowns = new Map<string, number>();

export function stepCar(dt: number, colliders: Circle[]): StepResult {
  if (input.reset) {
    input.reset = false;
    resetCar();
  }
  if (input.horn) {
    input.horn = false;
    car.hornPulse = 1;
    driveFxBus.emit("horn");
  }
  if (car.hornPulse > 0) car.hornPulse = Math.max(0, car.hornPulse - dt * 2.8);
  if (car.rampBoost > 0) car.rampBoost = Math.max(0, car.rampBoost - dt);
  for (const [id, cd] of rampCooldowns) {
    if (cd - dt <= 0) rampCooldowns.delete(id);
    else rampCooldowns.set(id, cd - dt);
  }

  const { throttle, steer } = resolveControls();
  const fx = -Math.sin(car.heading);
  const fz = -Math.cos(car.heading);
  // right-hand side of the car
  const rx = -fz;
  const rz = fx;

  let fwd = car.vx * fx + car.vz * fz;
  let lat = car.vx * rx + car.vz * rz;
  const before = fwd;

  const boostActive = input.boost || car.rampBoost > 0;
  const top = boostActive ? BOOST_SPEED + (car.rampBoost > 0 ? 4 : 0) : TOP_SPEED;
  car.braking = (throttle < 0 && fwd > 0.6) || (throttle > 0 && fwd < -0.6) || (input.handbrake && Math.abs(fwd) > 2);
  if (throttle > 0) {
    if (fwd < -0.5) fwd = Math.min(0, fwd + BRAKE * dt);
    else if (fwd < top) fwd = Math.min(top, fwd + ACCEL * throttle * dt * (boostActive ? 1.4 : 1));
  } else if (throttle < 0) {
    if (fwd > 0.5) fwd = Math.max(0, fwd - BRAKE * dt);
    else fwd = Math.max(-REVERSE_MAX, fwd + ACCEL * 0.7 * throttle * dt);
  }
  // rolling resistance, stronger when coasting; boost runs off gently when released
  fwd *= Math.exp(-(throttle === 0 ? (car.airborne ? 0.25 : 1.6) : 0.35) * dt);
  if (fwd > top) fwd += (top - fwd) * (1 - Math.exp(-2 * dt));

  // The stick requests a heading even at rest. Keyboard steering still follows
  // the signed speed, so backing up reverses the direction of the turn.
  const signedSpeed = Math.max(-1, Math.min(1, fwd / 5));
  const speedFactor = input.stickActive ? Math.max(STICK_MIN_TURN_FACTOR, Math.abs(signedSpeed)) : signedSpeed;
  const highSpeedEase = 1 - 0.3 * Math.min(1, Math.abs(fwd) / BOOST_SPEED);
  const yaw = steer * TURN_RATE * speedFactor * highSpeedEase * (input.handbrake ? 1.35 : 1) * (input.stickActive ? STICK_TURN_BOOST : 1);
  car.heading = wrap(car.heading + yaw * (car.airborne ? 0.35 : 1) * dt);

  // grip: sideways velocity dies quickly unless the handbrake is on (or airborne)
  const grip = car.airborne ? 0.4 : input.handbrake ? 1.4 : 9;
  lat *= Math.exp(-grip * dt);
  if (input.handbrake && !car.airborne) fwd *= Math.exp(-0.9 * dt);

  // rebuild velocity in the new heading frame (this is what makes the car carve, not slide)
  const nfx = -Math.sin(car.heading);
  const nfz = -Math.cos(car.heading);
  car.vx = nfx * fwd + -nfz * lat;
  car.vz = nfz * fwd + nfx * lat;

  car.x += car.vx * dt;
  car.z += car.vz * dt;

  let impact = 0;

  // Boost pads and mini jump ramps along open spokes
  if (!car.airborne) {
    for (let i = 0; i < RAMPS.length; i++) {
      const rp = RAMPS[i];
      if (rampCooldowns.has(rp.id)) continue;
      const dx = car.x - rp.x;
      const dz = car.z - rp.z;
      const c = Math.cos(-rp.heading);
      const s = Math.sin(-rp.heading);
      const lx = dx * c + dz * s;
      const lz = -dx * s + dz * c;
      if (Math.abs(lx) < rp.halfW && Math.abs(lz) < rp.halfL && Math.abs(fwd) > 4) {
        rampCooldowns.set(rp.id, 1.1);
        car.rampBoost = 0.65;
        const rfx = -Math.sin(rp.heading);
        const rfz = -Math.cos(rp.heading);
        const boostMag = 10;
        car.vx += (Math.sign(fwd) * nfx * 0.6 + rfx * 0.4) * boostMag;
        car.vz += (Math.sign(fwd) * nfz * 0.6 + rfz * 0.4) * boostMag;
        if (rp.kind === "ramp") {
          car.vy = 8.4;
          car.airborne = true;
        }
        driveFxBus.emit("ramp");
      }
    }
  }

  // Vertical jump physics & landing squish
  if (car.airborne || car.y > 0) {
    car.vy -= 24 * dt;
    car.y += car.vy * dt;
    if (car.y <= 0) {
      car.y = 0;
      const landImpact = Math.min(0.65, Math.abs(car.vy) / 14);
      car.vy = 0;
      car.airborne = false;
      impact = Math.max(impact, landImpact);
    }
  }

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.prop?.fall) continue;
    const dx = car.x - c.x;
    const dz = car.z - c.z;
    const min = c.r + CAR_RADIUS;
    const d2 = dx * dx + dz * dz;
    if (d2 >= min * min) continue;
    const d = Math.sqrt(d2);
    const speed = d === 0 ? Math.hypot(car.vx, car.vz) : 0;
    const nx = d > 0 ? dx / d : speed > 0 ? -car.vx / speed : -nfx;
    const nz = d > 0 ? dz / d : speed > 0 ? -car.vz / speed : -nfz;
    car.x = c.x + nx * min;
    car.z = c.z + nz * min;
    const vn = car.vx * nx + car.vz * nz;
    if (vn < 0) {
      if (c.prop) c.prop.fall = { x: -nx, z: -nz, elapsed: 0, clearance: min };
      // bounce a little, keep most of the tangential speed so the car slides along
      car.vx -= vn * nx * 1.35;
      car.vz -= vn * nz * 1.35;
      impact = Math.max(impact, Math.min(1, -vn / 16));
    }
  }

  // soft edge of the world
  const r = Math.hypot(car.x, car.z);
  if (r > WORLD_RADIUS) {
    const nx = car.x / r;
    const nz = car.z / r;
    car.x = nx * WORLD_RADIUS;
    car.z = nz * WORLD_RADIUS;
    const vn = car.vx * nx + car.vz * nz;
    if (vn > 0) {
      car.vx -= vn * nx * 1.4;
      car.vz -= vn * nz * 1.4;
      impact = Math.max(impact, Math.min(1, vn / 16));
    }
  }

  const afterFwd = car.vx * nfx + car.vz * nfz;
  car.speed = afterFwd;
  car.boosting = boostActive && Math.abs(afterFwd) > 2;
  car.boostHeat += ((car.boosting ? 1 : 0) - car.boostHeat) * (1 - Math.exp(-(car.boosting ? 6 : 2.5) * dt));
  car.drifting = !car.airborne && ((input.handbrake && Math.abs(afterFwd) > 3.5) || Math.abs(lat) > 3.4);
  if (impact > 0.16) driveFxBus.emit("impact", impact);
  if (Math.abs(afterFwd) > 0.5) car.moved = true;
  return {
    impact,
    accel: dt > 0 ? (afterFwd - before) / dt : 0,
    lateral: yaw * afterFwd,
    steer,
  };
}
