import type { Prop } from "./worldLayout";

export const RESTORE_SECONDS = 5;
export const RISE_SECONDS = 0.8;

export function easeRise(t: number) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

export function stepSceneryFall(prop: Prop, delta: number, carX: number, carZ: number) {
  const fall = prop.fall;
  if (!fall) return 0;
  fall.elapsed = Math.min(RESTORE_SECONDS, fall.elapsed + delta);
  const drop = Math.min(1, fall.elapsed / 0.45);
  const rise = easeRise((fall.elapsed - (RESTORE_SECONDS - RISE_SECONDS)) / RISE_SECONDS);

  // The prop is upright at five seconds. Restore its collider only once the car clears that spot.
  if (fall.elapsed === RESTORE_SECONDS && Math.hypot(carX - prop.x, carZ - prop.z) >= fall.clearance) {
    prop.fall = undefined;
  }
  return (Math.PI * 0.42) * drop * drop * (1 - rise);
}
