import { useEffect, useState } from "react";

/** Eases toward `ceiling` while a step without byte counts runs, so the number keeps moving but never claims the step is done. */
export function useSteppedProgress(floor: number, ceiling: number, active: boolean) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => setValue((v) => Math.max(v, floor) + (ceiling - Math.max(v, floor)) * 0.06), 120);
    return () => window.clearInterval(t);
  }, [floor, ceiling, active]);
  return Math.round(Math.max(value, floor) * 100);
}
