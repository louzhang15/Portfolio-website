/**
 * Shared mutable state between the DOM shell and the render loop. The loop reads and writes
 * plain objects every frame; React only hears about the rare changes (nearby stop, visits,
 * atmosphere, audio toggle, compass) through subscribe(), so driving never re-renders a component.
 */

export type Atmosphere = "day" | "golden" | "dusk";

export const input = {
  /** keyboard: -1..1, +1 = forward */
  throttle: 0,
  /** keyboard: -1..1, +1 = left */
  steer: 0,
  boost: false,
  handbrake: false,
  horn: false,
  /** touch / drag stick, in screen space: x right, y up, length 0..1 */
  stickActive: false,
  stickX: 0,
  stickY: 0,
  /** set by the shell (R key), consumed by the car */
  reset: false,
};

export const car = {
  x: 0,
  z: 0,
  y: 0,
  heading: 0,
  vx: 0,
  vz: 0,
  vy: 0,
  /** signed speed along the heading */
  speed: 0,
  /** true once the visitor has moved, to fade the hints */
  moved: false,
  /** dynamic telemetry & FX states written by physics, read by Car / DriveScene / HUD */
  airborne: false,
  drifting: false,
  braking: false,
  boosting: false,
  boostHeat: 0,
  rampBoost: 0,
  hornPulse: 0,
  /** true when sessionStorage restored a parked position on mount */
  restored: false,
};

export type DriveFxEvent = "discover" | "strike" | "impact" | "ramp" | "horn";
type FxListener = (event: DriveFxEvent, payload?: number) => void;
const fxListeners = new Set<FxListener>();

export const driveFxBus = {
  subscribe(listener: FxListener) {
    fxListeners.add(listener);
    return () => {
      fxListeners.delete(listener);
    };
  },
  emit(event: DriveFxEvent, payload?: number) {
    fxListeners.forEach((l) => l(event, payload));
  },
};

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

let nearbyId: string | null = null;
let lastNearbyId: string | null = null;
let visited: ReadonlySet<string> = new Set();
let moved = false;
let toast: { text: string; id: number } | null = null;
let district: string | null = null;
let atmosphere: Atmosphere = "day";
let soundOn = false;
let compassMode: string = "auto";
let strikes = 0;

const SESSION_KEY = "lz-drive-v1";
const ATMOSPHERES: Atmosphere[] = ["day", "golden", "dusk"];
let hydrated = false;

type SavedSession = {
  visited?: string[];
  strikes?: number;
  atmosphere?: Atmosphere;
  car?: { x: number; z: number; heading: number; moved: boolean };
};

export function saveDriveSession() {
  if (typeof window === "undefined") return;
  try {
    const payload: SavedSession = {
      visited: [...visited],
      strikes,
      atmosphere,
      car: { x: car.x, z: car.z, heading: car.heading, moved: car.moved },
    };
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  } catch {
    // ignore private-mode or quota errors
  }
}

export function hydrateDriveSession(): boolean {
  if (typeof window === "undefined" || hydrated) return car.restored;
  hydrated = true;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw) as SavedSession;
    if (Array.isArray(saved.visited)) {
      visited = new Set(saved.visited.filter((id): id is string => typeof id === "string"));
    }
    if (typeof saved.strikes === "number" && Number.isFinite(saved.strikes) && saved.strikes >= 0) {
      strikes = Math.floor(saved.strikes);
    }
    if (saved.atmosphere && ATMOSPHERES.includes(saved.atmosphere)) {
      atmosphere = saved.atmosphere;
    }
    if (
      saved.car &&
      typeof saved.car.x === "number" &&
      typeof saved.car.z === "number" &&
      typeof saved.car.heading === "number" &&
      Number.isFinite(saved.car.x) &&
      Number.isFinite(saved.car.z)
    ) {
      const r = Math.hypot(saved.car.x, saved.car.z);
      if (r <= WORLD_RADIUS + 2) {
        car.x = saved.car.x;
        car.z = saved.car.z;
        car.heading = saved.car.heading;
        car.moved = Boolean(saved.car.moved);
        moved = car.moved;
        car.restored = true;
      }
    }
    emit();
    return car.restored;
  } catch {
    return false;
  }
}

export const driveStore = {
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  getNearby: () => nearbyId,
  getLastNearby: () => lastNearbyId,
  getVisited: () => visited,
  getMoved: () => moved,
  getToast: () => toast,
  getDistrict: () => district,
  getAtmosphere: () => atmosphere,
  getSoundOn: () => soundOn,
  getCompassMode: () => compassMode,
  getStrikes: () => strikes,
  setDistrict(label: string | null) {
    if (label === district) return;
    district = label;
    emit();
  },
  setAtmosphere(next: Atmosphere) {
    if (next === atmosphere) return;
    atmosphere = next;
    saveDriveSession();
    emit();
  },
  cycleAtmosphere() {
    const idx = ATMOSPHERES.indexOf(atmosphere);
    const next = ATMOSPHERES[(idx + 1) % ATMOSPHERES.length];
    driveStore.setAtmosphere(next);
  },
  setSoundOn(on: boolean) {
    if (on === soundOn) return;
    soundOn = on;
    emit();
  },
  toggleSound() {
    driveStore.setSoundOn(!soundOn);
  },
  setCompassMode(mode: string) {
    if (mode === compassMode) return;
    compassMode = mode;
    emit();
  },
  toggleCompass() {
    driveStore.setCompassMode(compassMode === "off" ? "auto" : "off");
  },
  addStrike() {
    strikes += 1;
    driveFxBus.emit("strike", strikes);
    saveDriveSession();
    emit();
  },
  /** short message in the middle of the screen (bowling score, discovery, etc.) */
  toast(text: string) {
    toast = { text, id: (toast?.id ?? 0) + 1 };
    emit();
  },
  setNearby(id: string | null, stopTitle?: string, totalStops?: number) {
    if (id === nearbyId) return;
    nearbyId = id;
    if (id) lastNearbyId = id;
    if (id && !visited.has(id)) {
      visited = new Set([...visited, id]);
      driveFxBus.emit("discover", visited.size);
      if (stopTitle && totalStops) {
        toast = { text: `+1 ${stopTitle} · ${visited.size}/${totalStops}`, id: (toast?.id ?? 0) + 1 };
      }
      saveDriveSession();
    }
    emit();
  },
  markMoved() {
    if (moved) return;
    moved = true;
    emit();
  },
};

/** the camera never rotates, so screen directions map to fixed world directions */
export const CAMERA_OFFSET = { x: 14, y: 21, z: 19 } as const;
const fl = Math.hypot(CAMERA_OFFSET.x, CAMERA_OFFSET.z);
/** world direction of "screen up" and "screen right" on the ground plane */
export const SCREEN_UP = { x: -CAMERA_OFFSET.x / fl, z: -CAMERA_OFFSET.z / fl } as const;
export const SCREEN_RIGHT = { x: -SCREEN_UP.z, z: SCREEN_UP.x } as const;
/** yaw that makes a plane face the camera */
export const CAMERA_YAW = Math.atan2(CAMERA_OFFSET.x, CAMERA_OFFSET.z);

export const SPAWN = { x: 0, z: 6, heading: 0 } as const;
export const WORLD_RADIUS = 66;

// dev-only handle for the browser tests
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
  (window as unknown as { __drive?: unknown }).__drive = { car, input, driveStore };
}
