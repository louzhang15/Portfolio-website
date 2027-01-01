import { useSyncExternalStore } from "react";

/**
 * The studio is lit for the visitor's own clock, the same one the watch shows: low pink light at dawn, neutral window
 * light by day, amber in the evening, moonlight at night. The wall colours live in prototype.css ([data-light]);
 * `key` and `fill` here tint the 3D lights to match, so metal and wall agree.
 */
export type Light = "dawn" | "day" | "golden" | "night";

export const LIGHTS: Record<Light, { key: string; fill: string }> = {
  dawn: { key: "#ffd9c7", fill: "#d9def2" },
  day: { key: "#fff6e8", fill: "#e6eefc" },
  golden: { key: "#ffc689", fill: "#d5d3ea" },
  night: { key: "#bcd0ff", fill: "#ffd2a1" },
};

export const lightAt = (hour: number): Light =>
  hour >= 5 && hour < 9 ? "dawn" : hour >= 9 && hour < 16 ? "day" : hour >= 16 && hour < 20 ? "golden" : "night";

const subscribe = (notify: () => void) => {
  const t = window.setInterval(notify, 60_000);
  return () => window.clearInterval(t);
};
export const useLight = (): Light => useSyncExternalStore(subscribe, () => lightAt(new Date().getHours()), () => "day");
